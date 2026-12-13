from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.form import PublicFormOut, SubmitResponseRequest, SubmitResponseResult
from app.services import response_service

router = APIRouter(prefix="/api/public", tags=["public"])


@router.get("/{slug}", response_model=PublicFormOut)
def get_public_form(
    slug: str,
    db: Session = Depends(get_db),
) -> PublicFormOut:
    return response_service.get_public_form_by_slug(db, slug)


@router.post("/{slug}/responses", response_model=SubmitResponseResult, status_code=status.HTTP_201_CREATED)
def submit_public_response(
    slug: str,
    payload: SubmitResponseRequest,
    db: Session = Depends(get_db),
) -> SubmitResponseResult:
    return response_service.submit_public_response(db, slug, payload)
