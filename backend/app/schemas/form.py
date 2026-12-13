from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional, Union
from pydantic import BaseModel, ConfigDict, Field, field_validator


class QuestionType(str, Enum):
    SHORT_TEXT = "short_text"
    LONG_TEXT = "long_text"
    MULTIPLE_CHOICE = "multiple_choice"
    DROPDOWN = "dropdown"
    EMAIL = "email"
    NUMBER = "number"
    YES_NO = "yes_no"
    RATING = "rating"


class FormStatus(str, Enum):
    DRAFT = "draft"
    PUBLISHED = "published"


class ChoiceOption(BaseModel):
    id: str = Field(..., min_length=1, max_length=64)
    label: str = Field(..., min_length=1, max_length=255)


class QuestionSettings(BaseModel):
    placeholder: Optional[str] = None
    choices: Optional[List[ChoiceOption]] = None
    allow_multiple: Optional[bool] = False
    max_rating: Optional[int] = Field(default=5, ge=2, le=10)
    rating_shape: Optional[str] = Field(default="star")
    min_value: Optional[float] = None
    max_value: Optional[float] = None
    max_length: Optional[int] = Field(default=None, ge=1, le=5000)

    model_config = ConfigDict(extra="allow")


class FormTheme(BaseModel):
    primary_color: str = Field(default="#6D4AFF", max_length=32)
    background_color: str = Field(default="#FFFFFF", max_length=32)
    text_color: str = Field(default="#191919", max_length=32)
    button_text: str = Field(default="Continue", max_length=64)
    submit_text: str = Field(default="Submit", max_length=64)
    thank_you_title: str = Field(default="Thank you for your response!", max_length=255)
    thank_you_description: str = Field(
        default="Your submission has been recorded.", max_length=1000
    )
    show_progress_bar: bool = True
    show_question_numbers: bool = True

    model_config = ConfigDict(extra="allow")


class QuestionBase(BaseModel):
    type: QuestionType
    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = Field(default="", max_length=2000)
    required: bool = False
    position: int = Field(default=0, ge=0)
    settings_json: Dict[str, Any] = Field(default_factory=dict)

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Question title cannot be empty.")
        return stripped


class QuestionCreate(QuestionBase):
    id: Optional[str] = Field(default=None, max_length=36)


class QuestionOut(BaseModel):
    id: str
    form_id: str
    type: QuestionType
    title: str
    description: Optional[str] = ""
    required: bool
    position: int
    settings_json: Dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class FormCreate(BaseModel):
    title: str = Field(default="Untitled form", min_length=1, max_length=255)
    description: Optional[str] = Field(default="", max_length=2000)
    theme_json: Optional[FormTheme] = None
    questions: Optional[List[QuestionCreate]] = None

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Form title cannot be empty.")
        return stripped


class FormUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    slug: Optional[str] = Field(default=None, min_length=1, max_length=255)
    theme_json: Optional[Dict[str, Any]] = None
    questions: Optional[List[QuestionCreate]] = None

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("Form title cannot be empty.")
        return stripped


class FormSummaryOut(BaseModel):
    id: str
    title: str
    description: Optional[str] = ""
    slug: str
    status: FormStatus
    theme_json: Dict[str, Any]
    question_count: int = 0
    response_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class FormListOut(BaseModel):
    items: List[FormSummaryOut]
    total: int


class FormDetailOut(BaseModel):
    id: str
    title: str
    description: Optional[str] = ""
    slug: str
    status: FormStatus
    theme_json: Dict[str, Any]
    questions: List[QuestionOut] = Field(default_factory=list)
    response_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PublicFormOut(BaseModel):
    id: str
    title: str
    description: Optional[str] = ""
    slug: str
    status: FormStatus
    theme_json: Dict[str, Any]
    questions: List[QuestionOut] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class AnswerInput(BaseModel):
    question_id: str = Field(..., min_length=1, max_length=36)
    value: Optional[Union[str, int, float, bool, List[str], Dict[str, Any]]] = None


class SubmitResponseRequest(BaseModel):
    answers: List[AnswerInput] = Field(default_factory=list)
    submission_id: Optional[str] = Field(default=None, max_length=64)


class AnswerOut(BaseModel):
    id: str
    question_id: str
    question_title: Optional[str] = None
    question_type: Optional[QuestionType] = None
    answer_text: Optional[str] = None
    answer_json: Optional[Any] = None

    model_config = ConfigDict(from_attributes=True)


class SubmitResponseResult(BaseModel):
    id: str
    form_id: str
    submitted_at: datetime
    completion_status: str
    message: str = "Response submitted successfully."


class ResponseOut(BaseModel):
    id: str
    form_id: str
    submitted_at: datetime
    completion_status: str
    answers: List[AnswerOut] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class ResponseListOut(BaseModel):
    form_id: str
    form_title: str
    total: int
    questions: List[QuestionOut] = Field(default_factory=list)
    items: List[ResponseOut] = Field(default_factory=list)


class ResponseDetailOut(BaseModel):
    id: str
    form_id: str
    form_title: str
    submitted_at: datetime
    completion_status: str
    answers: List[AnswerOut] = Field(default_factory=list)


class OptionBreakdown(BaseModel):
    label: str
    count: int
    percentage: float


class QuestionStat(BaseModel):
    question_id: str
    title: str
    type: QuestionType
    position: int
    total_answers: int
    average: Optional[float] = None
    min_value: Optional[float] = None
    max_value: Optional[float] = None
    distribution: List[OptionBreakdown] = Field(default_factory=list)
    recent_answers: List[str] = Field(default_factory=list)


class StatsOut(BaseModel):
    form_id: str
    form_title: str
    status: FormStatus
    total_responses: int
    completed_responses: int
    last_submitted_at: Optional[datetime] = None
    question_stats: List[QuestionStat] = Field(default_factory=list)
