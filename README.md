# SmartCare — AI-Powered Hospital Assistant with Voice & Multilingual Support

SmartCare is a pilot-ready, low-cost hospital front-desk assistant web application designed for hospitals without existing hospital management software. It provides patients and visitors with hospital information, department navigation, sample doctor schedules, an AI & voice assistant in 23 languages, an appointment request workflow, and a protected staff admin dashboard.

> **Pilot Demo Notice:** All departments, doctors, phone extensions, and schedules currently seeded in SQLite are **fictional sample data** for demonstration until official hospital-approved data is onboarded.

---

## Key Features

- **Modern Responsive Hospital Website (React + Vite + Lucide Icons):** Clean white and medical-blue UI with Home, About, Services, Departments, Doctors, AI Chat Assistant, Appointment Request, Emergency Info, Contact Info, Language Selection, and Patient FAQs.
- **SmartCare AI Chatbot (FastAPI + Gemini API / Demo Mode):**
  - Integrates with Google Gemini (`GEMINI_API_KEY` in backend `.env`) using grounded hospital records from SQLite.
  - Automatically falls back to a clearly labelled **Demo AI Mode** if `GEMINI_API_KEY` is not set.
  - Built-in **Clinical Safety Guardrails**: never diagnoses or prescribes; immediately escalates urgent symptoms (e.g., chest pain, breathing difficulty) to **112 / 108** and the Emergency Department.
- **23-Language Support (22 Eighth Schedule Indian Languages + English):**
  - Supports Assamese, Bengali, Bodo, Dogri, Gujarati, Hindi, Kannada, Kashmiri, Konkani, Maithili, Malayalam, Manipuri, Marathi, Nepali, Odia, Punjabi, Sanskrit, Santali, Sindhi, Tamil, Telugu, Urdu, and English.
  - Automatic **Right-to-Left (RTL)** layout for Urdu, Kashmiri, and Sindhi.
- **Voice Assistant (Browser Web Speech API):**
  - Speech-to-Text microphone button and Text-to-Speech spoken responses with mute toggle.
  - Dynamically detects browser/OS voice support for the selected language and clearly informs the user when a browser or language voice is unavailable.
- **Appointment Request System & Protected Staff Admin Dashboard:**
  - Patients submit an **Appointment Request** (with consent) and receive a unique `REQ-...` ID. It is explicitly **not** a confirmed booking until reviewed by authorised hospital staff.
  - Staff Admin Portal protected by **PBKDF2-SHA256** password verification and **JWT Bearer authentication**.
- **Progressive Web App (PWA):**
  - Installable on mobile and desktop (`manifest.json`, `sw.js`, `offline.html`).
  - Never caches `/api/*` or private patient/appointment data offline.

---

## Project Structure

```text
SmartCare/
├── frontend/
│   ├── public/          # PWA manifest, service worker, offline fallback, icons
│   └── src/
│       ├── components/  # Header, ChatAssistant, AppointmentForm, AdminDashboard
│       ├── data/        # 23-language registry & UI translations
│       ├── services/    # REST API client & Web Speech voice helpers
│       ├── App.jsx
│       ├── App.css
│       ├── index.css
│       └── main.jsx
├── backend/
│   ├── app/
│   │   ├── database/    # SQLAlchemy session & idempotent demo seeding
│   │   ├── models/      # Department, Doctor, AppointmentRequest, FAQ
│   │   ├── routes/      # hospital, chat, appointments, admin
│   │   ├── schemas/     # Pydantic validation schemas
│   │   ├── services/    # auth_service (JWT/PBKDF2), ai_service (Gemini + safety)
│   │   ├── config.py
│   │   └── main.py
│   ├── tests/           # Pytest API & safety tests
│   ├── .env.example
│   └── requirements.txt
├── docs/
│   ├── DEPLOYMENT.md
│   └── TESTING_REPORT.md
└── README.md
```

---

## Local Setup & Execution

### 1. Backend (FastAPI + SQLite)

```powershell
cd SmartCare/backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

> **Windows Note:** If Windows Application Control blocks SQLAlchemy's compiled `.pyd` extension, install pure-Python SQLAlchemy:
> `.\.venv\Scripts\python.exe -m pip install "sqlalchemy==2.0.36" --no-binary sqlalchemy`

Configure environment variables:
```powershell
copy .env.example .env
# Edit .env to set ADMIN_PASSWORD (or ADMIN_PASSWORD_HASH), JWT_SECRET_KEY, and optionally GEMINI_API_KEY
```

Run the backend server:
```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- Swagger API Docs: `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/health`

Run backend tests:
```powershell
.\.venv\Scripts\python.exe -m pytest -v
```

### 2. Frontend (React + Vite)

```powershell
cd SmartCare/frontend
npm install
npm run dev
```
Open `http://localhost:5173` in Chrome or Edge.

---

## Safety & Pre-Deployment Requirements

Before deploying SmartCare in a real hospital environment:
1. Replace all demo departments, doctors, hours, and contact numbers with hospital-approved records.
2. Obtain **clinical leadership approval**, **security & penetration testing**, **data privacy compliance review**, and **hospital management sign-off**.
3. Follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for HTTPS, secret management, and PostgreSQL migration.
