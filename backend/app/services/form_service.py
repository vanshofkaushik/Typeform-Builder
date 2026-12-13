import uuid
from datetime import datetime, timezone
from typing import Dict, List, Optional
from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.models.form import Form, Question, Response, default_theme
from app.schemas.form import (
    FormCreate,
    FormDetailOut,
    FormListOut,
    FormStatus,
    FormSummaryOut,
    FormUpdate,
    QuestionOut,
)
from app.services.slug_service import generate_unique_slug


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _merge_theme(existing: Optional[dict], updates: Optional[dict]) -> dict:
    base = default_theme()
    if isinstance(existing, dict):
        base.update(existing)
    if isinstance(updates, dict):
        base.update(updates)
    return base


def _get_form_or_404(db: Session, form_id: str) -> Form:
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
    return form


def list_forms(
    db: Session,
    status_filter: Optional[str] = None,
    search: Optional[str] = None,
) -> FormListOut:
    query = db.query(Form)

    if status_filter and status_filter in (FormStatus.DRAFT.value, FormStatus.PUBLISHED.value):
        query = query.filter(Form.status == status_filter)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            (Form.title.ilike(term)) | (Form.description.ilike(term))
        )

    forms = query.order_by(Form.updated_at.desc()).all()

    if not forms:
        return FormListOut(items=[], total=0)

    form_ids = [f.id for f in forms]

    question_counts: Dict[str, int] = dict(
        db.query(Question.form_id, func.count(Question.id))
        .filter(Question.form_id.in_(form_ids))
        .group_by(Question.form_id)
        .all()
    )
    response_counts: Dict[str, int] = dict(
        db.query(Response.form_id, func.count(Response.id))
        .filter(Response.form_id.in_(form_ids))
        .group_by(Response.form_id)
        .all()
    )

    items = [
        FormSummaryOut(
            id=f.id,
            title=f.title,
            description=f.description or "",
            slug=f.slug,
            status=FormStatus(f.status),
            theme_json=f.theme_json or default_theme(),
            question_count=question_counts.get(f.id, 0),
            response_count=response_counts.get(f.id, 0),
            created_at=f.created_at,
            updated_at=f.updated_at,
        )
        for f in forms
    ]
    return FormListOut(items=items, total=len(items))


def get_form_detail(db: Session, form_id: str) -> FormDetailOut:
    form = _get_form_or_404(db, form_id)
    response_count = (
        db.query(func.count(Response.id)).filter(Response.form_id == form.id).scalar() or 0
    )
    sorted_questions = sorted(form.questions, key=lambda q: q.position)
    return FormDetailOut(
        id=form.id,
        title=form.title,
        description=form.description or "",
        slug=form.slug,
        status=FormStatus(form.status),
        theme_json=form.theme_json or default_theme(),
        questions=[QuestionOut.model_validate(q) for q in sorted_questions],
        response_count=response_count,
        created_at=form.created_at,
        updated_at=form.updated_at,
    )


def create_form(db: Session, payload: FormCreate) -> FormDetailOut:
    form_id = str(uuid.uuid4())
    slug = generate_unique_slug(db, payload.title)
    theme = _merge_theme(None, payload.theme_json.model_dump() if payload.theme_json else None)
    now = _utc_now()

    form = Form(
        id=form_id,
        title=payload.title,
        description=payload.description or "",
        slug=slug,
        status=FormStatus.DRAFT.value,
        theme_json=theme,
        created_at=now,
        updated_at=now,
    )

    db.add(form)

    if payload.questions:
        for idx, q_in in enumerate(payload.questions):
            q_id = q_in.id or str(uuid.uuid4())
            question = Question(
                id=q_id,
                form_id=form_id,
                type=q_in.type.value,
                title=q_in.title,
                description=q_in.description or "",
                required=q_in.required,
                position=idx,
                settings_json=q_in.settings_json or {},
                created_at=now,
                updated_at=now,
            )
            db.add(question)
    else:
        # Provide one welcoming starter question so new forms are immediately usable
        starter = Question(
            id=str(uuid.uuid4()),
            form_id=form_id,
            type="short_text",
            title="What is your name?",
            description="Let us know who we are speaking with.",
            required=True,
            position=0,
            settings_json={"placeholder": "Type your answer here..."},
            created_at=now,
            updated_at=now,
        )
        db.add(starter)

    db.commit()
    return get_form_detail(db, form_id)


def update_form(db: Session, form_id: str, payload: FormUpdate) -> FormDetailOut:
    form = _get_form_or_404(db, form_id)
    now = _utc_now()

    if payload.title is not None:
        form.title = payload.title

    if payload.description is not None:
        form.description = payload.description

    if payload.slug is not None and payload.slug != form.slug:
        form.slug = generate_unique_slug(
            db,
            payload.title or form.title,
            exclude_form_id=form.id,
            preferred_slug=payload.slug,
        )

    if payload.theme_json is not None:
        form.theme_json = _merge_theme(form.theme_json, payload.theme_json)

    if payload.questions is not None:
        existing_by_id: Dict[str, Question] = {q.id: q for q in form.questions}
        incoming_ids = set()

        for idx, q_in in enumerate(payload.questions):
            if q_in.id and q_in.id in existing_by_id:
                q_obj = existing_by_id[q_in.id]
                q_obj.type = q_in.type.value
                q_obj.title = q_in.title
                q_obj.description = q_in.description or ""
                q_obj.required = q_in.required
                q_obj.position = idx
                q_obj.settings_json = q_in.settings_json or {}
                q_obj.updated_at = now
                incoming_ids.add(q_obj.id)
            else:
                new_id = q_in.id or str(uuid.uuid4())
                # Guard against UUID collision across different forms
                if db.query(Question.id).filter(Question.id == new_id).first() is not None:
                    new_id = str(uuid.uuid4())
                new_q = Question(
                    id=new_id,
                    form_id=form.id,
                    type=q_in.type.value,
                    title=q_in.title,
                    description=q_in.description or "",
                    required=q_in.required,
                    position=idx,
                    settings_json=q_in.settings_json or {},
                    created_at=now,
                    updated_at=now,
                )
                db.add(new_q)
                incoming_ids.add(new_id)

        for existing_id, q_obj in existing_by_id.items():
            if existing_id not in incoming_ids:
                db.delete(q_obj)

    form.updated_at = now
    db.commit()
    return get_form_detail(db, form.id)


def delete_form(db: Session, form_id: str) -> None:
    form = _get_form_or_404(db, form_id)
    db.delete(form)
    db.commit()


def duplicate_form(db: Session, form_id: str) -> FormDetailOut:
    source = _get_form_or_404(db, form_id)
    now = _utc_now()
    new_form_id = str(uuid.uuid4())
    new_title = f"{source.title} (Copy)"[:255]
    new_slug = generate_unique_slug(db, new_title)

    copy_form = Form(
        id=new_form_id,
        title=new_title,
        description=source.description or "",
        slug=new_slug,
        status=FormStatus.DRAFT.value,
        theme_json=dict(source.theme_json or default_theme()),
        created_at=now,
        updated_at=now,
    )
    db.add(copy_form)

    sorted_questions = sorted(source.questions, key=lambda q: q.position)
    for idx, q in enumerate(sorted_questions):
        db.add(
            Question(
                id=str(uuid.uuid4()),
                form_id=new_form_id,
                type=q.type,
                title=q.title,
                description=q.description or "",
                required=q.required,
                position=idx,
                settings_json=dict(q.settings_json or {}),
                created_at=now,
                updated_at=now,
            )
        )

    db.commit()
    return get_form_detail(db, new_form_id)


def publish_form(db: Session, form_id: str) -> FormDetailOut:
    form = _get_form_or_404(db, form_id)
    if not form.questions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Add at least one question before publishing.",
        )
    if not form.slug:
        form.slug = generate_unique_slug(db, form.title, exclude_form_id=form.id)
    form.status = FormStatus.PUBLISHED.value
    form.updated_at = _utc_now()
    db.commit()
    return get_form_detail(db, form.id)


def unpublish_form(db: Session, form_id: str) -> FormDetailOut:
    form = _get_form_or_404(db, form_id)
    form.status = FormStatus.DRAFT.value
    form.updated_at = _utc_now()
    db.commit()
    return get_form_detail(db, form.id)
