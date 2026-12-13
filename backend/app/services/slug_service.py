import re
import secrets
from typing import Optional
from sqlalchemy.orm import Session

from app.models.form import Form


def slugify(text: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9\s-]", "", text.lower()).strip()
    hyphenated = re.sub(r"[\s_-]+", "-", cleaned).strip("-")
    return hyphenated[:60] or "form"


def generate_unique_slug(
    db: Session,
    title: str,
    exclude_form_id: Optional[str] = None,
    preferred_slug: Optional[str] = None,
) -> str:
    base = slugify(preferred_slug or title)

    query = db.query(Form).filter(Form.slug == base)
    if exclude_form_id:
        query = query.filter(Form.id != exclude_form_id)

    if query.first() is None and preferred_slug:
        return base

    # Append short random suffix if base already exists or no preferred_slug given
    if query.first() is None and not preferred_slug:
        candidate = f"{base}-{secrets.token_hex(3)}"
        existing = db.query(Form).filter(Form.slug == candidate)
        if exclude_form_id:
            existing = existing.filter(Form.id != exclude_form_id)
        if existing.first() is None:
            return candidate

    for _ in range(12):
        candidate = f"{base}-{secrets.token_hex(3)}"
        existing = db.query(Form).filter(Form.slug == candidate)
        if exclude_form_id:
            existing = existing.filter(Form.id != exclude_form_id)
        if existing.first() is None:
            return candidate

    return f"{base}-{secrets.token_hex(6)}"
