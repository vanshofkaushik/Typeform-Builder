import threading
import time
import uuid
from collections import Counter
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models.form import Answer, Form, Question, Response, default_theme
from app.schemas.form import (
    AnswerOut,
    FormStatus,
    OptionBreakdown,
    PublicFormOut,
    QuestionOut,
    QuestionStat,
    QuestionType,
    ResponseDetailOut,
    ResponseListOut,
    ResponseOut,
    StatsOut,
    SubmitResponseRequest,
    SubmitResponseResult,
)
from app.services.validation_service import validate_and_normalize_submission

# Thread-safe in-memory idempotency guard for accidental double-click submissions
_SUBMISSION_CACHE_LOCK = threading.Lock()
_SUBMISSION_CACHE: Dict[Tuple[str, str], Tuple[str, float]] = {}
_CACHE_TTL_SECONDS = 300.0


def _cleanup_cache(now_ts: float) -> None:
    expired = [k for k, (_, ts) in _SUBMISSION_CACHE.items() if now_ts - ts > _CACHE_TTL_SECONDS]
    for k in expired:
        _SUBMISSION_CACHE.pop(k, None)


def get_public_form_by_slug(db: Session, slug: str) -> PublicFormOut:
    form = (
        db.query(Form)
        .options(joinedload(Form.questions))
        .filter(Form.slug == slug)
        .first()
    )
    if not form:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Form not found.",
        )
    if form.status != FormStatus.PUBLISHED.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This form is not currently accepting responses.",
        )

    sorted_questions = sorted(form.questions, key=lambda q: q.position)
    return PublicFormOut(
        id=form.id,
        title=form.title,
        description=form.description or "",
        slug=form.slug,
        status=FormStatus(form.status),
        theme_json=form.theme_json or default_theme(),
        questions=[QuestionOut.model_validate(q) for q in sorted_questions],
    )


def submit_public_response(
    db: Session,
    slug: str,
    payload: SubmitResponseRequest,
) -> SubmitResponseResult:
    form = (
        db.query(Form)
        .options(joinedload(Form.questions))
        .filter(Form.slug == slug)
        .first()
    )
    if not form:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Form not found.",
        )
    if form.status != FormStatus.PUBLISHED.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only published forms can accept submissions.",
        )

    # Check idempotency key to prevent duplicate submissions from double clicks
    if payload.submission_id:
        cache_key = (slug, payload.submission_id)
        now_ts = time.time()
        with _SUBMISSION_CACHE_LOCK:
            _cleanup_cache(now_ts)
            cached = _SUBMISSION_CACHE.get(cache_key)
            if cached:
                existing_resp_id, _ = cached
                existing_resp = db.query(Response).filter(Response.id == existing_resp_id).first()
                if existing_resp:
                    return SubmitResponseResult(
                        id=existing_resp.id,
                        form_id=existing_resp.form_id,
                        submitted_at=existing_resp.submitted_at,
                        completion_status=existing_resp.completion_status,
                        message="Response already recorded.",
                    )

    sorted_questions = sorted(form.questions, key=lambda q: q.position)
    normalized_answers, errors = validate_and_normalize_submission(
        sorted_questions, payload.answers
    )
    if errors:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"message": "Validation failed for one or more questions.", "errors": errors},
        )

    now = datetime.now(timezone.utc)
    response_id = str(uuid.uuid4())

    response_obj = Response(
        id=response_id,
        form_id=form.id,
        submitted_at=now,
        completion_status="completed",
    )
    db.add(response_obj)

    for ans in normalized_answers:
        db.add(
            Answer(
                id=str(uuid.uuid4()),
                response_id=response_id,
                question_id=ans["question_id"],
                answer_text=ans["answer_text"],
                answer_json=ans["answer_json"],
            )
        )

    db.commit()
    db.refresh(response_obj)

    if payload.submission_id:
        with _SUBMISSION_CACHE_LOCK:
            _SUBMISSION_CACHE[(slug, payload.submission_id)] = (response_id, time.time())

    return SubmitResponseResult(
        id=response_obj.id,
        form_id=response_obj.form_id,
        submitted_at=response_obj.submitted_at,
        completion_status=response_obj.completion_status,
        message="Response submitted successfully.",
    )


def list_form_responses(db: Session, form_id: str) -> ResponseListOut:
    form = (
        db.query(Form)
        .options(joinedload(Form.questions))
        .filter(Form.id == form_id)
        .first()
    )
    if not form:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Form not found.",
        )

    sorted_questions = sorted(form.questions, key=lambda q: q.position)
    q_lookup: Dict[str, Question] = {q.id: q for q in sorted_questions}

    responses = (
        db.query(Response)
        .options(joinedload(Response.answers))
        .filter(Response.form_id == form.id)
        .order_by(Response.submitted_at.desc())
        .all()
    )

    items: List[ResponseOut] = []
    for resp in responses:
        ans_list = []
        for ans in resp.answers:
            q = q_lookup.get(ans.question_id)
            ans_list.append(
                AnswerOut(
                    id=ans.id,
                    question_id=ans.question_id,
                    question_title=q.title if q else None,
                    question_type=QuestionType(q.type) if q else None,
                    answer_text=ans.answer_text,
                    answer_json=ans.answer_json,
                )
            )
        items.append(
            ResponseOut(
                id=resp.id,
                form_id=resp.form_id,
                submitted_at=resp.submitted_at,
                completion_status=resp.completion_status,
                answers=ans_list,
            )
        )

    return ResponseListOut(
        form_id=form.id,
        form_title=form.title,
        total=len(items),
        questions=[QuestionOut.model_validate(q) for q in sorted_questions],
        items=items,
    )


def get_response_detail(db: Session, response_id: str) -> ResponseDetailOut:
    resp = (
        db.query(Response)
        .options(
            joinedload(Response.answers),
            joinedload(Response.form).joinedload(Form.questions),
        )
        .filter(Response.id == response_id)
        .first()
    )
    if not resp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Response not found.",
        )

    questions = sorted(resp.form.questions, key=lambda q: q.position)
    q_lookup = {q.id: q for q in questions}
    ans_by_qid = {ans.question_id: ans for ans in resp.answers}

    ordered_answers: List[AnswerOut] = []
    for q in questions:
        ans = ans_by_qid.get(q.id)
        ordered_answers.append(
            AnswerOut(
                id=ans.id if ans else f"empty-{q.id}",
                question_id=q.id,
                question_title=q.title,
                question_type=QuestionType(q.type),
                answer_text=ans.answer_text if ans else None,
                answer_json=ans.answer_json if ans else None,
            )
        )

    return ResponseDetailOut(
        id=resp.id,
        form_id=resp.form_id,
        form_title=resp.form.title,
        submitted_at=resp.submitted_at,
        completion_status=resp.completion_status,
        answers=ordered_answers,
    )


def get_form_stats(db: Session, form_id: str) -> StatsOut:
    form = (
        db.query(Form)
        .options(joinedload(Form.questions))
        .filter(Form.id == form_id)
        .first()
    )
    if not form:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Form not found.",
        )

    responses = (
        db.query(Response)
        .options(joinedload(Response.answers))
        .filter(Response.form_id == form.id)
        .order_by(Response.submitted_at.desc())
        .all()
    )

    total_responses = len(responses)
    completed_responses = sum(1 for r in responses if r.completion_status == "completed")
    last_submitted_at = responses[0].submitted_at if responses else None

    answers_by_question: Dict[str, List[Answer]] = {}
    for resp in responses:
        for ans in resp.answers:
            answers_by_question.setdefault(ans.question_id, []).append(ans)

    sorted_questions = sorted(form.questions, key=lambda q: q.position)
    question_stats: List[QuestionStat] = []

    for q in sorted_questions:
        q_answers = answers_by_question.get(q.id, [])
        q_type = QuestionType(q.type)
        total_ans = len(q_answers)
        settings = q.settings_json or {}

        average: Optional[float] = None
        min_v: Optional[float] = None
        max_v: Optional[float] = None
        distribution: List[OptionBreakdown] = []
        recent_answers: List[str] = []

        if q_type in (QuestionType.MULTIPLE_CHOICE, QuestionType.DROPDOWN):
            counter: Counter[str] = Counter()
            for ans in q_answers:
                selected = []
                if isinstance(ans.answer_json, dict) and isinstance(ans.answer_json.get("selected"), list):
                    selected = [str(item) for item in ans.answer_json["selected"]]
                elif ans.answer_text:
                    selected = [ans.answer_text]
                for item in selected:
                    counter[item] += 1

            # Include configured choices even if count is 0
            configured_labels = [
                str(c.get("label"))
                for c in (settings.get("choices") or [])
                if isinstance(c, dict) and c.get("label")
            ]
            seen = set()
            ordered_labels: List[str] = []
            for label in configured_labels:
                if label not in seen:
                    seen.add(label)
                    ordered_labels.append(label)
            for label in counter.keys():
                if label not in seen:
                    seen.add(label)
                    ordered_labels.append(label)

            denom = sum(counter.values()) or 1
            for label in ordered_labels:
                cnt = counter.get(label, 0)
                distribution.append(
                    OptionBreakdown(
                        label=label,
                        count=cnt,
                        percentage=round((cnt / denom) * 100, 1) if total_ans > 0 else 0.0,
                    )
                )

        elif q_type == QuestionType.YES_NO:
            counter = Counter()
            for ans in q_answers:
                if ans.answer_text in ("Yes", "No"):
                    counter[ans.answer_text] += 1
            for label in ("Yes", "No"):
                cnt = counter.get(label, 0)
                distribution.append(
                    OptionBreakdown(
                        label=label,
                        count=cnt,
                        percentage=round((cnt / total_ans) * 100, 1) if total_ans > 0 else 0.0,
                    )
                )

        elif q_type == QuestionType.RATING:
            max_rating = int(settings.get("max_rating") or 5)
            scores: List[int] = []
            counter = Counter()
            for ans in q_answers:
                try:
                    val = int(float(ans.answer_text or ""))
                    scores.append(val)
                    counter[str(val)] += 1
                except (TypeError, ValueError):
                    pass

            if scores:
                average = round(sum(scores) / len(scores), 2)
                min_v = float(min(scores))
                max_v = float(max(scores))

            for star in range(1, max_rating + 1):
                label = str(star)
                cnt = counter.get(label, 0)
                distribution.append(
                    OptionBreakdown(
                        label=label,
                        count=cnt,
                        percentage=round((cnt / len(scores)) * 100, 1) if scores else 0.0,
                    )
                )

        elif q_type == QuestionType.NUMBER:
            nums: List[float] = []
            for ans in q_answers:
                try:
                    nums.append(float(ans.answer_text or ""))
                except (TypeError, ValueError):
                    pass
            if nums:
                average = round(sum(nums) / len(nums), 2)
                min_v = min(nums)
                max_v = max(nums)
            recent_answers = [ans.answer_text for ans in q_answers[:8] if ans.answer_text]

        else:
            recent_answers = [ans.answer_text for ans in q_answers[:8] if ans.answer_text]

        question_stats.append(
            QuestionStat(
                question_id=q.id,
                title=q.title,
                type=q_type,
                position=q.position,
                total_answers=total_ans,
                average=average,
                min_value=min_v,
                max_value=max_v,
                distribution=distribution,
                recent_answers=recent_answers,
            )
        )

    return StatsOut(
        form_id=form.id,
        form_title=form.title,
        status=FormStatus(form.status),
        total_responses=total_responses,
        completed_responses=completed_responses,
        last_submitted_at=last_submitted_at,
        question_stats=question_stats,
    )
