from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.form import (
    FormCreate,
    FormDetailOut,
    FormListOut,
    FormUpdate,
    ResponseDetailOut,
    ResponseListOut,
    StatsOut,
)
from app.services import form_service, response_service

router = APIRouter(prefix="/api", tags=["forms"])


@router.get("/forms", response_model=FormListOut)
def list_forms(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
) -> FormListOut:
    return form_service.list_forms(db, status_filter=status_filter, search=search)


@router.post("/forms", response_model=FormDetailOut, status_code=status.HTTP_201_CREATED)
def create_form(
    payload: FormCreate,
    db: Session = Depends(get_db),
) -> FormDetailOut:
    return form_service.create_form(db, payload)


@router.get("/forms/{form_id}", response_model=FormDetailOut)
def get_form(
    form_id: str,
    db: Session = Depends(get_db),
) -> FormDetailOut:
    return form_service.get_form_detail(db, form_id)


@router.put("/forms/{form_id}", response_model=FormDetailOut)
def update_form(
    form_id: str,
    payload: FormUpdate,
    db: Session = Depends(get_db),
) -> FormDetailOut:
    return form_service.update_form(db, form_id, payload)


@router.delete("/forms/{form_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_form(
    form_id: str,
    db: Session = Depends(get_db),
) -> None:
    form_service.delete_form(db, form_id)


@router.post("/forms/{form_id}/duplicate", response_model=FormDetailOut, status_code=status.HTTP_201_CREATED)
def duplicate_form(
    form_id: str,
    db: Session = Depends(get_db),
) -> FormDetailOut:
    return form_service.duplicate_form(db, form_id)


@router.post("/forms/{form_id}/publish", response_model=FormDetailOut)
def publish_form(
    form_id: str,
    db: Session = Depends(get_db),
) -> FormDetailOut:
    return form_service.publish_form(db, form_id)


@router.post("/forms/{form_id}/unpublish", response_model=FormDetailOut)
def unpublish_form(
    form_id: str,
    db: Session = Depends(get_db),
) -> FormDetailOut:
    return form_service.unpublish_form(db, form_id)


@router.get("/forms/{form_id}/responses", response_model=ResponseListOut)
def get_form_responses(
    form_id: str,
    db: Session = Depends(get_db),
) -> ResponseListOut:
    return response_service.list_form_responses(db, form_id)


@router.get("/responses/{response_id}", response_model=ResponseDetailOut)
def get_response_detail(
    response_id: str,
    db: Session = Depends(get_db),
) -> ResponseDetailOut:
    return response_service.get_response_detail(db, response_id)


@router.get("/forms/{form_id}/stats", response_model=StatsOut)
def get_form_stats(
    form_id: str,
    db: Session = Depends(get_db),
) -> StatsOut:
    return response_service.get_form_stats(db, form_id)
