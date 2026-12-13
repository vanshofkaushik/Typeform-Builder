import math
import re
from typing import Any, Dict, List, Optional, Tuple
from email_validator import EmailNotValidError, validate_email

from app.models.form import Question
from app.schemas.form import AnswerInput, QuestionType

EMAIL_FALLBACK_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class ValidationFieldError:
    def __init__(self, question_id: str, message: str):
        self.question_id = question_id
        self.message = message

    def to_dict(self) -> Dict[str, str]:
        return {"question_id": self.question_id, "message": self.message}


def _is_empty(value: Any) -> bool:
    if value is None:
        return True
    if isinstance(value, str):
        return value.strip() == ""
    if isinstance(value, list):
        return len(value) == 0
    if isinstance(value, dict):
        return len(value) == 0
    return False


def validate_and_normalize_submission(
    questions: List[Question],
    submitted_answers: List[AnswerInput],
) -> Tuple[List[Dict[str, Any]], List[Dict[str, str]]]:
    answer_map: Dict[str, Any] = {item.question_id: item.value for item in submitted_answers}
    normalized_records: List[Dict[str, Any]] = []
    errors: List[Dict[str, str]] = []

    for q in questions:
        raw_value = answer_map.get(q.id)
        settings = q.settings_json or {}

        if _is_empty(raw_value):
            if q.required:
                errors.append(
                    ValidationFieldError(q.id, "Please answer this required question.").to_dict()
                )
            continue

        q_type = QuestionType(q.type)

        if q_type in (QuestionType.SHORT_TEXT, QuestionType.LONG_TEXT):
            text_val = str(raw_value).strip()
            max_len = settings.get("max_length")
            if isinstance(max_len, int) and len(text_val) > max_len:
                errors.append(
                    ValidationFieldError(
                        q.id, f"Response must be at most {max_len} characters."
                    ).to_dict()
                )
                continue
            normalized_records.append(
                {
                    "question_id": q.id,
                    "answer_text": text_val,
                    "answer_json": {"value": text_val},
                }
            )

        elif q_type == QuestionType.EMAIL:
            email_val = str(raw_value).strip()
            try:
                parsed = validate_email(email_val, check_deliverability=False)
                email_val = parsed.normalized
            except EmailNotValidError:
                errors.append(
                    ValidationFieldError(q.id, "Please enter a valid email address.").to_dict()
                )
                continue

            normalized_records.append(
                {
                    "question_id": q.id,
                    "answer_text": email_val,
                    "answer_json": {"value": email_val},
                }
            )

        elif q_type == QuestionType.NUMBER:
            try:
                num_val = float(raw_value) if not isinstance(raw_value, bool) else float("nan")
            except (TypeError, ValueError):
                errors.append(
                    ValidationFieldError(q.id, "Please enter a valid number.").to_dict()
                )
                continue

            if not math.isfinite(num_val):
                errors.append(
                    ValidationFieldError(q.id, "Please enter a valid finite number.").to_dict()
                )
                continue

            min_val = settings.get("min_value")
            max_val = settings.get("max_value")
            if min_val is not None and num_val < float(min_val):
                errors.append(
                    ValidationFieldError(q.id, f"Value must be at least {min_val}.").to_dict()
                )
                continue
            if max_val is not None and num_val > float(max_val):
                errors.append(
                    ValidationFieldError(q.id, f"Value must be at most {max_val}.").to_dict()
                )
                continue

            display_num: Any = int(num_val) if num_val.is_integer() else num_val
            normalized_records.append(
                {
                    "question_id": q.id,
                    "answer_text": str(display_num),
                    "answer_json": {"value": display_num},
                }
            )

        elif q_type == QuestionType.YES_NO:
            val_str = str(raw_value).strip().lower()
            if val_str in ("yes", "true", "1", "y"):
                canonical = "Yes"
            elif val_str in ("no", "false", "0", "n"):
                canonical = "No"
            else:
                errors.append(
                    ValidationFieldError(q.id, "Please select Yes or No.").to_dict()
                )
                continue

            normalized_records.append(
                {
                    "question_id": q.id,
                    "answer_text": canonical,
                    "answer_json": {"value": canonical},
                }
            )

        elif q_type == QuestionType.RATING:
            try:
                rating_float = float(raw_value)
                if not rating_float.is_integer():
                    raise ValueError("Rating must be a whole number")
                rating_val = int(rating_float)
            except (TypeError, ValueError):
                errors.append(
                    ValidationFieldError(q.id, "Please choose a valid rating.").to_dict()
                )
                continue

            max_rating = int(settings.get("max_rating") or 5)
            if rating_val < 1 or rating_val > max_rating:
                errors.append(
                    ValidationFieldError(
                        q.id, f"Rating must be between 1 and {max_rating}."
                    ).to_dict()
                )
                continue

            normalized_records.append(
                {
                    "question_id": q.id,
                    "answer_text": str(rating_val),
                    "answer_json": {"value": rating_val, "max_rating": max_rating},
                }
            )

        elif q_type in (QuestionType.MULTIPLE_CHOICE, QuestionType.DROPDOWN):
            choices = settings.get("choices") or []
            label_by_id = {
                str(c.get("id")): str(c.get("label"))
                for c in choices
                if isinstance(c, dict) and c.get("id") and c.get("label")
            }
            valid_labels = {str(c.get("label")) for c in choices if isinstance(c, dict) and c.get("label")}

            allow_multiple = bool(settings.get("allow_multiple", False)) and q_type == QuestionType.MULTIPLE_CHOICE

            raw_items: List[str]
            if isinstance(raw_value, list):
                if not allow_multiple and len(raw_value) > 1:
                    errors.append(
                        ValidationFieldError(q.id, "Please select only one option.").to_dict()
                    )
                    continue
                raw_items = [str(item).strip() for item in raw_value if str(item).strip()]
            else:
                raw_items = [str(raw_value).strip()]

            resolved_labels: List[str] = []
            invalid = False
            for item in raw_items:
                if item in label_by_id:
                    resolved_labels.append(label_by_id[item])
                elif item in valid_labels:
                    resolved_labels.append(item)
                elif not choices:
                    # Fallback if no choices configured
                    resolved_labels.append(item)
                else:
                    invalid = True
                    break

            if invalid or not resolved_labels:
                errors.append(
                    ValidationFieldError(q.id, "Please select a valid option.").to_dict()
                )
                continue

            normalized_records.append(
                {
                    "question_id": q.id,
                    "answer_text": ", ".join(resolved_labels),
                    "answer_json": {
                        "value": resolved_labels if allow_multiple else resolved_labels[0],
                        "selected": resolved_labels,
                    },
                }
            )

    return normalized_records, errors
