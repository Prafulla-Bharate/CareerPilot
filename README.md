# CareerPilot

CareerPilot is a full-stack career guidance platform delivered as a single monorepo.
It combines a Django REST backend with a Vite + React frontend to support profile building, career prediction, learning paths, job search, interview preparation, analytics, and AI-assisted guidance.

## Product Vision

CareerAI helps a user move through the full career-support lifecycle:

1. Create and enrich a profile.
2. Assess goals, background, and skills.
3. Generate an ML-based career prediction.
4. Enrich the prediction with LLM-guided insights.
5. Build an adaptive learning path.
6. Search for jobs and save applications.
7. Practice interviews with text, audio, and video inputs.
8. Track progress and recommended next actions.

The repository is structured so the backend and frontend live together and can be pushed as one GitHub project from the root `CareerGuidance/` folder.

## Repository Layout

```text
CareerGuidance/
├── CareerAI/            # Django backend
├── careerAI_Frontend/   # React frontend
├── .gitignore
└── README.md
```

## Core Capabilities

### Identity and Profile

- User registration, login, token refresh, logout
- Email verification and password reset flows
- User profile creation and updates
- Education, experience, skills, interests, and preference management
- Resume parsing preview and profile completeness tracking

### Career Intelligence

- ML-backed career prediction
- LLM-enriched career roadmaps and explanations
- Career family mapping across software, data, cloud, security, mobile, design, QA, product, leadership, infrastructure, and enterprise tracks
- Salary ranges, demand signals, growth trends, and recommended roles

### Learning and Adaptation

- Personalized learning paths
- Phase-based progression
- Resource completion tracking
- Quiz and checkpoint analysis
- Adaptive remedial injections for weak concepts
- Skill mastery decay and refresher quizzes
- Certificate verification and project review support

### Jobs and Applications

- Job discovery and search workflows
- Saved jobs
- Job applications and application status history
- Job-search analytics and response metrics

### Interview Preparation

- Practice sessions and interview rounds
- Question generation and evaluation
- Confidence, scheduling, tips, and feedback
- Multimodal support for text, audio, and video-based answers
- Hosted speech-to-text through Groq Whisper-compatible transcription

### Analytics

- Dashboard metrics for user progress
- Career analytics
- Learning analytics
- Job-search analytics
- Interview analytics
- Activity logging

## Architecture Overview

```mermaid
flowchart LR
    U[User] --> FE[Frontend\nVite + React]
    FE -->|JWT / REST| BE[Django REST API]
    BE --> AUTH[Auth and Profile Apps]
    BE --> CAREER[Career Prediction and Roadmap]
    BE --> LEARN[Adaptive Learning Engine]
    BE --> JOBS[Jobs and Applications]
    BE --> INT[Interview Practice and STT]
    BE --> ANA[Analytics and Logging]
    CAREER --> ML[Career ML Model]
    CAREER --> LLM[LLM Provider\nGemini / Groq]
    LEARN --> LLM
    INT --> STT[Groq Whisper STT]
    INT --> LLM
    JOBS --> EXT[External Job APIs]
    BE --> DB[(Database)]
    BE --> REDIS[(Redis)]
    BE --> OBS[Monitoring / Sentry / Logs]
```

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant Services
    participant ML
    participant LLM
    participant External

    User->>Frontend: Enter profile or choose a flow
    Frontend->>API: Authenticated REST request
    API->>Services: Validate and orchestrate business logic
    Services->>ML: Generate career prediction if needed
    Services->>LLM: Enrich roadmap, interview content, or learning guidance
    Services->>External: Fetch jobs, transcripts, or other integrations
    ML-->>Services: Prediction output
    LLM-->>Services: Structured AI response
    External-->>Services: API response
    Services-->>API: Final domain result
    API-->>Frontend: JSON payload
    Frontend-->>User: Rendered UI and next actions
```

## Backend Architecture

The backend follows a feature-app structure under `CareerAI/apps/` and a service-oriented design.

### Main Apps

- `apps.users` for authentication, user lifecycle, and preferences
- `apps.profile` for education, experience, skills, and resume parsing support
- `apps.career` for prediction, roadmap generation, and career-path content
- `apps.learning` for adaptive learning paths, checkpoints, and mastery tracking
- `apps.jobs` for search, saved jobs, and applications
- `apps.interview` for practice sessions, evaluation, scheduling, and tips
- `apps.analytics` for metrics and progress reporting
- `apps.core` for health checks, shared chat, and API infrastructure helpers

### Backend Design Pattern

- Views stay thin and delegate logic to services
- Serializers validate and shape payloads
- Services contain the business rules and orchestration
- Signals are used where event-driven side effects make sense
- Middleware, renderers, and pagination provide cross-cutting API behavior

### Backend API Surface

The main route groups are mounted from the root API configuration:

- `auth/`
- `profile/`
- `career/`
- `learning/`
- `jobs/`
- `interview/`
- `analytics/`
- `health/`

Useful endpoints include:

- `auth/register/`
- `auth/login/`
- `auth/refresh/`
- `auth/logout/`
- `auth/verify-email/`
- `auth/resend-verification/`
- `auth/forgot-password/`
- `auth/reset-password/`
- `auth/change-password/`
- `auth/user/`
- `auth/preferences/`
- `profile/`
- `profile/picture/`
- `profile/parse-resume/`
- `profile/completeness/`
- `career/predict/`
- `learning/`
- `jobs/`
- `interview/sessions/`
- `interview/stats/`
- `interview/confidence-metrics/`
- `interview/schedules/upcoming/`
- `interview/tips/featured/`
- `analytics/dashboard/`
- `analytics/career/`
- `analytics/learning/`
- `analytics/job-search/`
- `analytics/interview/`

## Frontend Architecture

The frontend is a React application built with Vite and organized around routes, contexts, and reusable components.

### Frontend Stack

- React 18
- TypeScript
- Vite
- React Router
- TanStack Query
- Axios
- Tailwind CSS
- Radix UI primitives
- Framer Motion
- Recharts
- Sonner

### Frontend Route Map

The main client routes are:

- Public: `/`, `/login`, `/register`, `/forgot-password`, `/reset-password`
- Protected: `/home`, `/profile`, `/profile/create`, `/onboarding`, `/learning`, `/learning/phase/:phaseId`, `/interview`, `/jobs`, `/predictions`, `/analytics`, `/settings`, `/progress`

The frontend uses protected routing for authenticated views and keeps the dashboard, learning, interview, jobs, and analytics flows separated by route.

## Functional Workflows

### 1. Profile Creation Workflow

```mermaid
flowchart TD
    A[User registers or logs in] --> B[Open profile creation]
    B --> C[Add education and experience]
    C --> D[Add skills, interests, and preferences]
    D --> E[Upload or parse resume]
    E --> F[Calculate profile completeness]
    F --> G[Trigger career prediction and roadmap]
```

Profile data is stored in dedicated profile models for education, experience, skills, and related enrichment data. The profile flow is intended to become the foundation for career prediction, learning recommendations, and interview preparation.

### 2. Career Prediction and LLM Path Generation

The career module combines two layers:

- ML model inference for a fast initial career prediction
- LLM-based enrichment for salary context, trends, skills, and roadmap guidance

The prediction engine uses a simplified architecture:

- Get an ML career prediction with confidence
- Enrich the result with Gemini or another configured LLM provider
- Fall back gracefully to ML-only output if the LLM call fails

The career reference layer covers:

- Suggested titles and aliases
- Career families such as software, data, cloud, security, mobile, design, QA, product, leadership, infrastructure, writer, and enterprise
- Salary ranges and progression bands
- Demand level and trend context
- Top companies and locations
- Required skills, growth factors, and challenges
- Role-based day-in-the-life summaries

### 3. Adaptive Learning Workflow

```mermaid
flowchart TD
    A[User enters learning path] --> B[Complete phase content]
    B --> C[Attempt checkpoint or quiz]
    C --> D{Score threshold met?}
    D -- Yes --> E[Continue to next phase]
    D -- No --> F[Analyze weak concepts]
    F --> G[Generate remedial content with Gemini]
    G --> H[Inject resources and verification quiz]
    H --> I[Track mastery and progress]
    I --> J[Update analytics and next steps]
```

The adaptive engine performs:

- Weak-concept detection from checkpoint attempts
- Targeted remedial content generation
- Resource injection into the current phase or path
- Skill mastery tracking with decay logic
- Refresh quizzes for retention
- Project submission review and certificate verification support

### 4. Job Search Workflow

```mermaid
flowchart TD
    A[Search jobs] --> B[View results]
    B --> C[Save a job]
    C --> D[Track application status]
    D --> E[Record activity and analytics]
    E --> F[Recommend next steps]
```

The jobs layer supports saved jobs, application updates, and activity history. Analytics aggregates the resulting job-search behavior so users can see applied jobs, response rates, interviews scheduled, and related trends.

### 5. Interview Preparation Workflow

```mermaid
flowchart TD
    A[Choose interview mode] --> B[Practice session or round]
    B --> C[Answer via text, audio, or video]
    C --> D[If audio/video, extract or transcribe media]
    D --> E[Evaluate answer against rubric]
    E --> F[Return score and feedback]
    F --> G[Show tips, confidence metrics, and next questions]
```

The interview service includes:

- Session lifecycle management
- Question generation and evaluation
- Rounds, schedules, tips, and confidence metrics
- Hosted STT using Groq Whisper-compatible transcription
- Video support through ffmpeg audio extraction
- JSON-based LLM grading for structured feedback

This makes the interview experience multimodal rather than text-only.

### 6. Analytics Workflow

Analytics is used to turn user actions into decision support:

- Profile completeness and growth
- Learning time, path completion, and streaks
- Job applications and response rates
- Interview performance and confidence patterns
- Career-specific progress summaries

## AI and ML Stack

### Career Prediction

- Local or bundled ML model for fast career prediction
- Confidence-aware output
- Enrichment by LLM for explanation and recommendation quality

### LLM Providers

- Gemini for roadmap and adaptive learning content generation
- Groq for hosted interview transcription and structured evaluation
- Provider selection through environment variables

### Multimodal Interview Support

- Audio uploads for transcription
- Video uploads with audio extraction through ffmpeg
- Text-based answers for direct evaluation
- Structured JSON output for scores, strengths, improvements, and suggestions

## Data and Storage

- Local development can use SQLite
- Production is intended for PostgreSQL
- Redis is available for caching or other configured workflows
- Media and static assets are handled separately from source code
- Training artifacts and generated data remain out of Git unless explicitly required

## Environment Variables

Keep secrets out of version control. Use `.env.example` as the template.

Common variables include:

- `DEBUG`
- `SECRET_KEY`
- `ALLOWED_HOSTS`
- `DATABASE_URL` or `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`
- `REDIS_URL`
- `JWT_SECRET_KEY`
- `FRONTEND_URL`
- `BACKEND_URL`
- `GOOGLE_AI_API_KEY`
- `GROQ_API_KEY`
- `INTERVIEW_LLM_PROVIDER`
- `GROQ_LLM_MODEL`
- `GROQ_STT_MODEL`
- `RAPIDAPI_KEY`
- `YOUTUBE_API_KEY`
- `SENDGRID_API_KEY`

Important: rotate any real keys before pushing the repository publicly.

## Local Setup

### Backend

```powershell
cd CareerGuidance\CareerAI
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

### Frontend

```powershell
cd CareerGuidance\careerAI_Frontend
npm install
npm run dev
```

### Production Build Check

```powershell
cd CareerGuidance\careerAI_Frontend
npm run build
```

## Quality Checks

Run these before committing:

```powershell
cd CareerGuidance\CareerAI
python manage.py check
```

```powershell
cd CareerGuidance\careerAI_Frontend
npm run build
npm run lint
```

If the backend test suite is configured, run:

```powershell
cd CareerGuidance\CareerAI
pytest
```

## What Should Stay Out of Git

The root `.gitignore` excludes:

- Python caches and virtual environments
- `.env` files and secrets
- SQLite databases and local logs
- `staticfiles` and generated media
- `node_modules` and frontend build output
- cache folders and temporary artifacts
- training notebooks and generated ML data that are not required at runtime

## Deployment Notes

- The backend can be deployed separately or behind the same domain as the frontend
- Configure CORS and CSRF origins for the final frontend URL
- Use managed PostgreSQL and Redis in production
- Set production environment variables explicitly instead of relying on local defaults
- Keep media storage and static hosting outside the source tree

## GitHub Push Flow

Push from the monorepo root, not from the backend folder.

```powershell
cd CareerGuidance
git status --short
git add .
git commit -m "Initial monorepo commit"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

If the remote already exists, skip `git remote add origin`.

## Troubleshooting

- If Git only shows the backend folder, the repository root is wrong and should be `CareerGuidance/`
- If build artifacts appear in status, the root `.gitignore` needs to be updated
- If secrets ever landed in history, rotate them and rebuild the public commit history before sharing

## Summary

This repository is intended to be a complete product monorepo. The current structure supports:

- Profile creation and enrichment
- ML-based career prediction
- LLM-generated path and guidance content
- Adaptive learning and remedial study flows
- Job search and application tracking
- Multimodal interview practice with speech-to-text support
- Analytics and progress reporting
