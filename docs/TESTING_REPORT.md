# SmartCare — Testing Report

**Date:** 2026-12-08  
**Environment:** Windows (Python 3.12.10, Node.js v26.14.0, Vite 5.4.21, SQLite)

---

## 1. Backend Automated Tests (`pytest`)

Command: `.\.venv\Scripts\python.exe -m pytest -v` (in `SmartCare/backend`)  
Result: **4 passed in 2.05s**

| Test Case | Scope Verified | Status |
|---|---|---|
| `test_root_and_health` | `GET /` and `GET /health` return 200 and service health | PASSED |
| `test_departments_and_doctors_and_faqs` | `GET /api/departments` (all 8 required departments), `GET /api/doctors`, `GET /api/faqs` | PASSED |
| `test_chat_demo_and_safety_guardrails` | `POST /api/chat` Demo AI Mode, urgent symptom emergency escalation (`112`/`108`), and diagnosis/prescription refusal | PASSED |
| `test_appointments_and_admin_protection` | Unauthenticated `GET /api/appointments` returns `401`; consent validation returns `422`; `POST /api/appointments` creates `REQ-*` in SQLite; `POST /api/admin/login` issues JWT; admin `GET` and `PATCH` update status | PASSED |

---

## 2. Frontend Build Verification (`vite build`)

Command: `npm.cmd run build` (in `SmartCare/frontend`)  
Result: **Succeeded in 5.99s** (1590 modules transformed; `dist/index.html`, CSS, and JS bundles generated with 0 errors).

---

## 3. Live Frontend–Backend Proxy Integration Test

Started FastAPI (`python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000`) and Vite (`npm.cmd run dev -- --host 127.0.0.1 --port 5173`) and verified end-to-end requests through the Vite `/api` proxy:

- `GET http://127.0.0.1:5173/` → `200 OK`
- `GET http://127.0.0.1:5173/manifest.json` → `200 OK`
- `GET http://127.0.0.1:5173/api/departments` → `8` departments returned
- `GET http://127.0.0.1:5173/api/doctors` → `9` sample doctors returned
- `POST http://127.0.0.1:5173/api/chat` (Hindi selected) → `mode: demo`, `language_code: hi`
- `POST http://127.0.0.1:5173/api/chat` (`"chest pain"`) → `is_emergency_escalation: True`

---

## 4. External Dependencies & Browser Notes

- **Gemini AI Mode:** Requires setting `GEMINI_API_KEY` in `SmartCare/backend/.env`. Without it, SmartCare runs in **Demo AI Mode** using grounded SQLite hospital data.
- **Voice Input / Output:** Uses browser `SpeechRecognition` and `speechSynthesis`. Availability of specific Indian language voices depends on the user's browser and OS voice packs; SmartCare detects this at runtime and notifies the user when a voice is unavailable.
- **Windows Application Control Note:** Pure-Python SQLAlchemy (`sqlalchemy==2.0.36 --no-binary sqlalchemy`) and launching via `python.exe -m uvicorn` were used to comply with Windows Application Control policies.
