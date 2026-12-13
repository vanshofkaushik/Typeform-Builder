import os
import tempfile
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.seed import seed_database


@pytest.fixture()
def client():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    test_url = f"sqlite:///{db_path}"
    test_engine = create_engine(test_url, connect_args={"check_same_thread": False})

    @event.listens_for(test_engine, "connect")
    def _pragma(dbapi_connection, _record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    db = TestingSessionLocal()
    seed_database(db)
    # Call a second time to verify idempotency
    seed_database(db)
    db.close()

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    test_engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_seed_data_and_idempotency(client: TestClient):
    res = client.get("/api/forms")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] == 2
    titles = {item["title"] for item in data["items"]}
    assert "Customer Feedback Survey" in titles
    assert "Job Application" in titles

    feedback = next(i for i in data["items"] if i["title"] == "Customer Feedback Survey")
    assert feedback["status"] == "published"
    assert feedback["question_count"] == 6
    assert feedback["response_count"] == 5

    job = next(i for i in data["items"] if i["title"] == "Job Application")
    assert job["status"] == "published"
    assert job["question_count"] == 5
    assert job["response_count"] == 3


def test_form_crud_duplicate_publish_unpublish(client: TestClient):
    # Create form
    create_res = client.post(
        "/api/forms",
        json={
            "title": "Product Launch Waitlist",
            "description": "Sign up for early access",
            "questions": [
                {
                    "type": "short_text",
                    "title": "Your name",
                    "required": True,
                    "position": 0,
                    "settings_json": {"placeholder": "Alex"},
                },
                {
                    "type": "email",
                    "title": "Work email",
                    "required": True,
                    "position": 1,
                    "settings_json": {},
                },
                {
                    "type": "rating",
                    "title": "Excitement level",
                    "required": False,
                    "position": 2,
                    "settings_json": {"max_rating": 5, "rating_shape": "star"},
                },
            ],
        },
    )
    assert create_res.status_code == 201
    form = create_res.json()
    form_id = form["id"]
    slug = form["slug"]
    assert form["status"] == "draft"
    assert len(form["questions"]) == 3

    # Draft form cannot be accessed publicly
    pub_draft = client.get(f"/api/public/{slug}")
    assert pub_draft.status_code == 403

    # Publish form
    pub_res = client.post(f"/api/forms/{form_id}/publish")
    assert pub_res.status_code == 200
    assert pub_res.json()["status"] == "published"

    # Public endpoint works
    pub_ok = client.get(f"/api/public/{slug}")
    assert pub_ok.status_code == 200
    assert len(pub_ok.json()["questions"]) == 3

    # Update form (rename + reorder)
    qs = form["questions"]
    reordered = [
        {**qs[1], "position": 0},
        {**qs[0], "position": 1},
        {**qs[2], "position": 2},
    ]
    upd_res = client.put(
        f"/api/forms/{form_id}",
        json={"title": "Product Launch VIP Waitlist", "questions": reordered},
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["title"] == "Product Launch VIP Waitlist"
    assert upd_res.json()["questions"][0]["id"] == qs[1]["id"]

    # Duplicate form
    dup_res = client.post(f"/api/forms/{form_id}/duplicate")
    assert dup_res.status_code == 201
    dup_form = dup_res.json()
    assert dup_form["title"] == "Product Launch VIP Waitlist (Copy)"
    assert dup_form["status"] == "draft"
    assert dup_form["id"] != form_id
    assert dup_form["slug"] != slug

    # Unpublish form
    unpub_res = client.post(f"/api/forms/{form_id}/unpublish")
    assert unpub_res.status_code == 200
    assert unpub_res.json()["status"] == "draft"

    # Delete forms
    del_res = client.delete(f"/api/forms/{form_id}")
    assert del_res.status_code == 204
    assert client.get(f"/api/forms/{form_id}").status_code == 404


def test_public_submission_validation_and_idempotency(client: TestClient):
    pub = client.get("/api/public/customer-feedback-survey")
    assert pub.status_code == 200
    questions = pub.json()["questions"]
    q_by_type = {q["type"]: q for q in questions}

    # Invalid submission (missing required + invalid email)
    bad_res = client.post(
        "/api/public/customer-feedback-survey/responses",
        json={
            "answers": [
                {"question_id": q_by_type["email"]["id"], "value": "not-an-email"},
            ]
        },
    )
    assert bad_res.status_code == 422

    # Valid submission with submission_id idempotency key
    payload = {
        "submission_id": "test-sub-001",
        "answers": [
            {"question_id": q_by_type["short_text"]["id"], "value": "Jordan Lee"},
            {"question_id": q_by_type["email"]["id"], "value": "jordan@example.com"},
            {"question_id": q_by_type["multiple_choice"]["id"], "value": "Outstanding"},
            {"question_id": q_by_type["rating"]["id"], "value": 5},
            {"question_id": q_by_type["long_text"]["id"], "value": "Great experience!"},
            {"question_id": q_by_type["yes_no"]["id"], "value": "Yes"},
        ],
    }
    ok_res_1 = client.post("/api/public/customer-feedback-survey/responses", json=payload)
    assert ok_res_1.status_code == 201
    resp_id = ok_res_1.json()["id"]

    # Double click retry with same submission_id returns same response id
    ok_res_2 = client.post("/api/public/customer-feedback-survey/responses", json=payload)
    assert ok_res_2.status_code == 201
    assert ok_res_2.json()["id"] == resp_id

    # Verify stats and responses reflect 6 total responses now
    forms = client.get("/api/forms").json()["items"]
    feedback = next(i for i in forms if i["slug"] == "customer-feedback-survey")
    assert feedback["response_count"] == 6

    stats = client.get(f"/api/forms/{feedback['id']}/stats").json()
    assert stats["total_responses"] == 6
    rating_stat = next(s for s in stats["question_stats"] if s["type"] == "rating")
    assert rating_stat["average"] is not None

    responses_res = client.get(f"/api/forms/{feedback['id']}/responses").json()
    assert responses_res["total"] == 6

    detail_res = client.get(f"/api/responses/{resp_id}")
    assert detail_res.status_code == 200
    assert len(detail_res.json()["answers"]) == 6
