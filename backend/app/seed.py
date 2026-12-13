import uuid
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.models.form import Answer, Form, Question, Response, default_theme


def seed_database(db: Session) -> None:
    """Populate initial example forms and realistic responses if database is empty."""
    if db.query(Form).first() is not None:
        return

    now = datetime.now(timezone.utc)

    # ------------------------------------------------------------------
    # Form 1: Customer Feedback Survey
    # ------------------------------------------------------------------
    feedback_form_id = str(uuid.uuid4())
    feedback_theme = {
        **default_theme(),
        "primary_color": "#6D4AFF",
        "thank_you_title": "Thanks for sharing your feedback!",
        "thank_you_description": "Your insights help us build a better experience for everyone.",
    }
    feedback_form = Form(
        id=feedback_form_id,
        title="Customer Feedback Survey",
        description="Help us understand what you love and where we can improve.",
        slug="customer-feedback-survey",
        status="published",
        theme_json=feedback_theme,
        created_at=now - timedelta(days=5),
        updated_at=now - timedelta(hours=3),
    )
    db.add(feedback_form)

    q1_id = str(uuid.uuid4())
    q2_id = str(uuid.uuid4())
    q3_id = str(uuid.uuid4())
    q4_id = str(uuid.uuid4())
    q5_id = str(uuid.uuid4())
    q6_id = str(uuid.uuid4())

    feedback_questions = [
        Question(
            id=q1_id,
            form_id=feedback_form_id,
            type="short_text",
            title="What is your name?",
            description="We'd love to know who we're hearing from.",
            required=True,
            position=0,
            settings_json={"placeholder": "Type your name here..."},
            created_at=now - timedelta(days=5),
            updated_at=now - timedelta(days=5),
        ),
        Question(
            id=q2_id,
            form_id=feedback_form_id,
            type="email",
            title="What is your email address?",
            description="Only used if we need to follow up on your feedback.",
            required=True,
            position=1,
            settings_json={"placeholder": "name@example.com"},
            created_at=now - timedelta(days=5),
            updated_at=now - timedelta(days=5),
        ),
        Question(
            id=q3_id,
            form_id=feedback_form_id,
            type="multiple_choice",
            title="How was your experience?",
            description="Select the option that best matches your recent interaction.",
            required=True,
            position=2,
            settings_json={
                "choices": [
                    {"id": "exp-1", "label": "Outstanding"},
                    {"id": "exp-2", "label": "Good"},
                    {"id": "exp-3", "label": "Okay"},
                    {"id": "exp-4", "label": "Needs improvement"},
                ],
                "allow_multiple": False,
            },
            created_at=now - timedelta(days=5),
            updated_at=now - timedelta(days=5),
        ),
        Question(
            id=q4_id,
            form_id=feedback_form_id,
            type="rating",
            title="Rate our service.",
            description="1 is poor and 5 is exceptional.",
            required=True,
            position=3,
            settings_json={"max_rating": 5, "rating_shape": "star"},
            created_at=now - timedelta(days=5),
            updated_at=now - timedelta(days=5),
        ),
        Question(
            id=q5_id,
            form_id=feedback_form_id,
            type="long_text",
            title="What can we improve?",
            description="Share any suggestions, friction points, or feature ideas.",
            required=False,
            position=4,
            settings_json={"placeholder": "Tell us what would make it 10x better..."},
            created_at=now - timedelta(days=5),
            updated_at=now - timedelta(days=5),
        ),
        Question(
            id=q6_id,
            form_id=feedback_form_id,
            type="yes_no",
            title="Would you recommend us?",
            description="Think about recommending us to a friend or colleague.",
            required=True,
            position=5,
            settings_json={},
            created_at=now - timedelta(days=5),
            updated_at=now - timedelta(days=5),
        ),
    ]
    db.add_all(feedback_questions)

    feedback_samples = [
        {
            "offset_hours": 48,
            "answers": {
                q1_id: ("Elena Rostova", {"value": "Elena Rostova"}),
                q2_id: ("elena.rostova@acme.io", {"value": "elena.rostova@acme.io"}),
                q3_id: ("Outstanding", {"value": "Outstanding", "selected": ["Outstanding"]}),
                q4_id: ("5", {"value": 5, "max_rating": 5}),
                q5_id: ("The onboarding flow is super clean. Would love keyboard shortcuts in analytics too!", {"value": "The onboarding flow is super clean. Would love keyboard shortcuts in analytics too!"}),
                q6_id: ("Yes", {"value": "Yes"}),
            },
        },
        {
            "offset_hours": 36,
            "answers": {
                q1_id: ("Marcus Vance", {"value": "Marcus Vance"}),
                q2_id: ("mvance@northstar.co", {"value": "mvance@northstar.co"}),
                q3_id: ("Good", {"value": "Good", "selected": ["Good"]}),
                q4_id: ("4", {"value": 4, "max_rating": 5}),
                q5_id: ("Faster CSV exports for large surveys would be helpful.", {"value": "Faster CSV exports for large surveys would be helpful."}),
                q6_id: ("Yes", {"value": "Yes"}),
            },
        },
        {
            "offset_hours": 22,
            "answers": {
                q1_id: ("Priya Nair", {"value": "Priya Nair"}),
                q2_id: ("priya@studioloom.com", {"value": "priya@studioloom.com"}),
                q3_id: ("Outstanding", {"value": "Outstanding", "selected": ["Outstanding"]}),
                q4_id: ("5", {"value": 5, "max_rating": 5}),
                q5_id: ("Nothing right now, support answered our question within 10 minutes.", {"value": "Nothing right now, support answered our question within 10 minutes."}),
                q6_id: ("Yes", {"value": "Yes"}),
            },
        },
        {
            "offset_hours": 11,
            "answers": {
                q1_id: ("Daniel Kim", {"value": "Daniel Kim"}),
                q2_id: ("dkim@finpulse.dev", {"value": "dkim@finpulse.dev"}),
                q3_id: ("Okay", {"value": "Okay", "selected": ["Okay"]}),
                q4_id: ("3", {"value": 3, "max_rating": 5}),
                q5_id: ("Mobile preview could show tablet breakpoints as well.", {"value": "Mobile preview could show tablet breakpoints as well."}),
                q6_id: ("No", {"value": "No"}),
            },
        },
        {
            "offset_hours": 4,
            "answers": {
                q1_id: ("Sofia Alvarez", {"value": "Sofia Alvarez"}),
                q2_id: ("sofia@brightpath.org", {"value": "sofia@brightpath.org"}),
                q3_id: ("Good", {"value": "Good", "selected": ["Good"]}),
                q4_id: ("4", {"value": 4, "max_rating": 5}),
                q5_id: ("Adding custom Slack notifications would make our workflow seamless.", {"value": "Adding custom Slack notifications would make our workflow seamless."}),
                q6_id: ("Yes", {"value": "Yes"}),
            },
        },
    ]

    for sample in feedback_samples:
        resp_id = str(uuid.uuid4())
        db.add(
            Response(
                id=resp_id,
                form_id=feedback_form_id,
                submitted_at=now - timedelta(hours=sample["offset_hours"]),
                completion_status="completed",
            )
        )
        for q_id, (ans_text, ans_json) in sample["answers"].items():
            db.add(
                Answer(
                    id=str(uuid.uuid4()),
                    response_id=resp_id,
                    question_id=q_id,
                    answer_text=ans_text,
                    answer_json=ans_json,
                )
            )

    # ------------------------------------------------------------------
    # Form 2: Job Application
    # ------------------------------------------------------------------
    job_form_id = str(uuid.uuid4())
    job_theme = {
        **default_theme(),
        "primary_color": "#5B38E8",
        "submit_text": "Submit application",
        "thank_you_title": "Application received!",
        "thank_you_description": "Our hiring team will review your profile and reach out within 5 business days.",
    }
    job_form = Form(
        id=job_form_id,
        title="Job Application",
        description="Apply to join our engineering, design, or product teams.",
        slug="job-application",
        status="published",
        theme_json=job_theme,
        created_at=now - timedelta(days=3),
        updated_at=now - timedelta(hours=5),
    )
    db.add(job_form)

    jq1_id = str(uuid.uuid4())
    jq2_id = str(uuid.uuid4())
    jq3_id = str(uuid.uuid4())
    jq4_id = str(uuid.uuid4())
    jq5_id = str(uuid.uuid4())

    job_questions = [
        Question(
            id=jq1_id,
            form_id=job_form_id,
            type="short_text",
            title="Full name",
            description="Please enter your first and last name.",
            required=True,
            position=0,
            settings_json={"placeholder": "Jane Doe"},
            created_at=now - timedelta(days=3),
            updated_at=now - timedelta(days=3),
        ),
        Question(
            id=jq2_id,
            form_id=job_form_id,
            type="email",
            title="Email address",
            description="We'll send interview updates to this email.",
            required=True,
            position=1,
            settings_json={"placeholder": "jane.doe@example.com"},
            created_at=now - timedelta(days=3),
            updated_at=now - timedelta(days=3),
        ),
        Question(
            id=jq3_id,
            form_id=job_form_id,
            type="dropdown",
            title="Select your department",
            description="Choose the team you are applying to.",
            required=True,
            position=2,
            settings_json={
                "choices": [
                    {"id": "dept-1", "label": "Engineering"},
                    {"id": "dept-2", "label": "Product Design"},
                    {"id": "dept-3", "label": "Product Management"},
                    {"id": "dept-4", "label": "Data & Analytics"},
                    {"id": "dept-5", "label": "Growth & Marketing"},
                ]
            },
            created_at=now - timedelta(days=3),
            updated_at=now - timedelta(days=3),
        ),
        Question(
            id=jq4_id,
            form_id=job_form_id,
            type="number",
            title="Years of experience",
            description="Enter total years of relevant professional experience.",
            required=True,
            position=3,
            settings_json={"min_value": 0, "max_value": 50, "placeholder": "e.g. 4"},
            created_at=now - timedelta(days=3),
            updated_at=now - timedelta(days=3),
        ),
        Question(
            id=jq5_id,
            form_id=job_form_id,
            type="long_text",
            title="Tell us about yourself",
            description="Highlight projects you are proud of and why you'd like to join.",
            required=True,
            position=4,
            settings_json={"placeholder": "Share a brief overview of your background..."},
            created_at=now - timedelta(days=3),
            updated_at=now - timedelta(days=3),
        ),
    ]
    db.add_all(job_questions)

    job_samples = [
        {
            "offset_hours": 30,
            "answers": {
                jq1_id: ("Aarav Mehta", {"value": "Aarav Mehta"}),
                jq2_id: ("aarav.mehta@devmail.io", {"value": "aarav.mehta@devmail.io"}),
                jq3_id: ("Engineering", {"value": "Engineering", "selected": ["Engineering"]}),
                jq4_id: ("5", {"value": 5}),
                jq5_id: ("Full-stack engineer focused on TypeScript, React, and Python APIs. Built real-time collaborative editors at my previous startup.", {"value": "Full-stack engineer focused on TypeScript, React, and Python APIs. Built real-time collaborative editors at my previous startup."}),
            },
        },
        {
            "offset_hours": 18,
            "answers": {
                jq1_id: ("Claire Bennett", {"value": "Claire Bennett"}),
                jq2_id: ("claire@bennettdesign.co", {"value": "claire@bennettdesign.co"}),
                jq3_id: ("Product Design", {"value": "Product Design", "selected": ["Product Design"]}),
                jq4_id: ("6", {"value": 6}),
                jq5_id: ("Design systems lead passionate about accessible SaaS interfaces and high-craft micro-interactions.", {"value": "Design systems lead passionate about accessible SaaS interfaces and high-craft micro-interactions."}),
            },
        },
        {
            "offset_hours": 7,
            "answers": {
                jq1_id: ("Lucas Thorne", {"value": "Lucas Thorne"}),
                jq2_id: ("lthorne@cloudmetrics.ai", {"value": "lthorne@cloudmetrics.ai"}),
                jq3_id: ("Engineering", {"value": "Engineering", "selected": ["Engineering"]}),
                jq4_id: ("3", {"value": 3}),
                jq5_id: ("Backend specialist experienced in FastAPI, distributed queues, and SQL query optimization.", {"value": "Backend specialist experienced in FastAPI, distributed queues, and SQL query optimization."}),
            },
        },
    ]

    for sample in job_samples:
        resp_id = str(uuid.uuid4())
        db.add(
            Response(
                id=resp_id,
                form_id=job_form_id,
                submitted_at=now - timedelta(hours=sample["offset_hours"]),
                completion_status="completed",
            )
        )
        for q_id, (ans_text, ans_json) in sample["answers"].items():
            db.add(
                Answer(
                    id=str(uuid.uuid4()),
                    response_id=resp_id,
                    question_id=q_id,
                    answer_text=ans_text,
                    answer_json=ans_json,
                )
            )

    db.commit()
