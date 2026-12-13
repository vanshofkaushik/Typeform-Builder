# Typeform Studio — Full-Stack Conversational Form Builder

A production-quality, Typeform-inspired conversational form builder and analytics platform built with **Next.js (App Router + TypeScript + Tailwind CSS)** and **FastAPI (SQLAlchemy + SQLite + Pydantic)**.

---

## Project Overview

Typeform Studio reproduces Typeform's clean SaaS workspace and signature one-question-at-a-time respondent experience:

- **Workspace Dashboard (`/dashboard`)**: Search, filter (`All`, `Published`, `Draft`), inline rename, duplicate, publish/unpublish, copy public links, and delete with confirmation.
- **3-Pane Form Builder (`/builder/[id]`)**:
  - Left sidebar with `@dnd-kit` drag-and-drop question reordering, duplicate, and delete.
  - Center interactive canvas with inline title and description editing.
  - Right settings panel supporting all **8 question types**, validation constraints, form color themes, button labels, and custom thank-you screens.
  - Debounced autosave with live save-state indicator and a full-screen **Live Preview** powered by the real respondent player.
- **Conversational Respondent Experience (`/form/[slug]`)**:
  - Full-screen, one-question-at-a-time flow with animated transitions (`framer-motion`), top progress bar, keyboard navigation (`Enter`, `↑`/`↓`, `A–Z` for choices, `Y`/`N` for Yes/No, `1–9` for ratings), client + server validation, and idempotent submission to prevent double-click duplicates.
- **Results & Analytics (`/results/[id]`)**:
  - Live database-backed metrics, question breakdown charts (`recharts`), Yes/No splits, rating averages, individual response inspection drawer, and RFC-4180 CSV export.

---

## Tech Stack

### Frontend
- **Next.js 14** (App Router) + **React 18** + **TypeScript**
- **Tailwind CSS**
- **Framer Motion** (animated transitions, modals, drawers, toasts)
- **Lucide React** (clean iconography)
- **@dnd-kit/core** & **@dnd-kit/sortable** (accessible drag-and-drop reordering)
- **Axios** (typed API client with error normalization)
- **Recharts** (analytics charts)

### Backend
- **Python 3.13** + **FastAPI**
- **SQLAlchemy 2.0 ORM** + **SQLite** (with `PRAGMA foreign_keys=ON`)
- **Pydantic v2** & **pydantic-settings**
- **Uvicorn**

---

## Directory Structure

```text
typeform-builder/
├── frontend/
│   ├── app/
│   │   ├── page.tsx                  # Redirects to /dashboard
│   │   ├── dashboard/page.tsx        # Workspace dashboard
│   │   ├── create/page.tsx           # Create blank form or quick-start template
│   │   ├── builder/[id]/page.tsx     # 3-pane form builder
│   │   ├── form/[slug]/page.tsx      # Public conversational respondent experience
│   │   ├── results/[id]/page.tsx     # Analytics & response viewer
│   │   └── settings/page.tsx         # Workspace preferences
│   ├── components/
│   │   ├── builder/                  # Sidebar DnD items, canvas, settings, preview, share
│   │   ├── dashboard/                # Form cards & actions
│   │   ├── layout/                   # Workspace shell & navigation
│   │   ├── respondent/               # Conversational player & 8 question inputs
│   │   ├── results/                  # Recharts breakdowns & submission table
│   │   └── ui/                       # Toast provider, confirmation modal, badges
│   ├── hooks/                        # useDebounce, useToast
│   ├── lib/                          # Axios API client, validation, CSV export, metadata
│   ├── types/                        # Strict TypeScript interfaces
│   ├── public/
│   ├── package.json
│   └── .env.example
├── backend/
│   ├── app/
│   │   ├── models/                   # SQLAlchemy ORM models (Form, Question, Response, Answer)
│   │   ├── routers/                  # FastAPI route handlers (/api/forms, /api/public)
│   │   ├── schemas/                  # Pydantic v2 request/response schemas
│   │   ├── services/                 # Business logic, validation, slugging, analytics
│   │   ├── config.py                 # Environment settings
│   │   ├── database.py               # Engine, session, SQLite FK pragma, init_db
│   │   ├── seed.py                   # Idempotent initial seed data
│   │   └── main.py                   # FastAPI application entrypoint
│   ├── tests/                        # Pytest integration & validation tests
│   ├── requirements.txt
│   └── .env.example
└── README.md
```

---

## Local Setup & Installation

### 1. Backend Setup (FastAPI + SQLite)

```bash
cd typeform-builder/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

On startup, `init_db()` automatically creates the SQLite database (`typeform.db`) and `seed_database()` populates two published sample forms (**Customer Feedback Survey** and **Job Application**) with realistic sample responses if the database is empty.

Run backend tests:
```bash
cd typeform-builder/backend
.venv/bin/pytest -v
```

### 2. Frontend Setup (Next.js)

```bash
cd typeform-builder/frontend
npm install
cp .env.example .env.local
npm run dev
```

Visit `http://localhost:3000`.

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./typeform.db` | SQLAlchemy database connection URL |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated allowed frontend origins |
| `ENVIRONMENT` | `development` | Runtime environment identifier |

### Frontend (`frontend/.env.local`)
| Variable | Default | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Base URL of the FastAPI backend |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | Base URL of the Next.js frontend |

---

## Database Schema

Four relational tables with UUID primary keys, foreign key indexes, and `ON DELETE CASCADE` referential integrity:

- **`forms`**: `id` (UUID PK), `title`, `description`, `slug` (unique, indexed), `status` (`draft` | `published`), `theme_json` (JSON), `created_at`, `updated_at`
- **`questions`**: `id` (UUID PK), `form_id` (FK -> `forms.id`), `type` (`short_text` | `long_text` | `multiple_choice` | `dropdown` | `email` | `number` | `yes_no` | `rating`), `title`, `description`, `required`, `position`, `settings_json` (JSON), `created_at`, `updated_at`
- **`responses`**: `id` (UUID PK), `form_id` (FK -> `forms.id`), `submitted_at`, `completion_status`
- **`answers`**: `id` (UUID PK), `response_id` (FK -> `responses.id`), `question_id` (FK -> `questions.id`), `answer_text`, `answer_json` (JSON)

---

## API Documentation

Interactive OpenAPI/Swagger documentation is available at `http://localhost:8000/docs` when the backend is running.

### Workspace & Builder Endpoints
- `GET /api/forms` — List forms with optional `status` (`draft` | `published`) and `search` filters.
- `POST /api/forms` — Create a new form (with optional initial questions & theme).
- `GET /api/forms/{id}` — Retrieve full form definition with ordered questions.
- `PUT /api/forms/{id}` — Update form metadata, theme, and transactionally sync/reorder questions while preserving existing question IDs.
- `DELETE /api/forms/{id}` — Delete form and cascade-remove questions, responses, and answers.
- `POST /api/forms/{id}/duplicate` — Duplicate a form and its questions into a new draft.
- `POST /api/forms/{id}/publish` — Publish a form so its public URL accepts responses.
- `POST /api/forms/{id}/unpublish` — Revert a form back to draft status.

### Public Respondent Endpoints
- `GET /api/public/{slug}` — Fetch published form definition for respondents (`403` if draft, `404` if missing).
- `POST /api/public/{slug}/responses` — Validate and store a response transactionally (`422` with field-level errors on invalid input, idempotent via `submission_id`).

### Results & Analytics Endpoints
- `GET /api/forms/{id}/responses` — List all submissions and answers for a form.
- `GET /api/responses/{id}` — Retrieve detailed question-by-question answers for one submission.
- `GET /api/forms/{id}/stats` — Compute aggregate response metrics, choice distributions, rating averages, and numeric bounds from SQLite.

---

## Architecture Overview

1. **Layered Backend**: Routers handle HTTP transport and status codes, Services encapsulate business logic (slug generation, transactional question syncing, validation, statistics), Models define SQLAlchemy tables with cascade constraints, and Schemas enforce strict Pydantic v2 contracts.
2. **Shared Validation Rules**: Both the frontend (`lib/validation.ts`) and backend (`services/validation_service.py`) validate required questions, email syntax, numeric min/max bounds, choice membership, Yes/No canonicalization, and rating scales.
3. **Question ID Preservation**: On builder saves (`PUT /api/forms/{id}`), existing question UUIDs are preserved across edits and drag-and-drop reorders so historical `answers.question_id` references remain accurate.

---

## Deployment Instructions

### Backend on Render
1. Create a new **Web Service** on Render pointing to `typeform-builder/backend`.
2. Build Command: `pip install -r requirements.txt`
3. Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Set environment variables:
   - `CORS_ORIGINS=https://<your-vercel-domain>.vercel.app`
   - `ENVIRONMENT=production`
   - (Optional) Attach a Render Persistent Disk and set `DATABASE_URL=sqlite:////var/data/typeform.db` so SQLite persists across deploys.

### Frontend on Vercel
1. Import the repository on Vercel with **Root Directory** set to `typeform-builder/frontend`.
2. Set environment variables:
   - `NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com`
   - `NEXT_PUBLIC_APP_URL=https://<your-vercel-domain>.vercel.app`
3. Deploy — Vercel automatically builds and serves the Next.js App Router app.

---

## Assumptions

- Single default creator workspace is assumed without login/auth flows, as specified in the assignment scope.
- Public respondent URLs (`/form/[slug]`) require no authentication and only accept submissions when the form status is `published`.
- Seed data runs automatically once when the `forms` table is empty so subsequent restarts never duplicate forms or responses.
