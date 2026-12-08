# SmartCare — Future Production Deployment Guide

This guide outlines the steps required to move SmartCare from a local SQLite pilot to a production hospital environment.

## 1. Mandatory Pre-Launch Approvals

Before connecting real patient data or publishing SmartCare for live hospital use:
- **Clinical Approval:** Medical leadership must review and approve all department descriptions, emergency escalation messages, and AI system prompts.
- **Privacy & Legal Review:** Ensure patient consent text, data retention policies, and access logs comply with local healthcare data protection regulations (e.g., India's DPDP Act).
- **Security Testing:** Perform vulnerability scanning and penetration testing on the API, authentication endpoints, and admin dashboard.
- **Hospital Management Sign-off:** Confirm operational readiness of the front-desk team to monitor and confirm incoming appointment requests.

## 2. Production Configuration Checklist

1. **Secrets & Environment Variables:**
   - Generate a strong random `JWT_SECRET_KEY` (at least 32 bytes).
   - Store `ADMIN_PASSWORD_HASH` (PBKDF2-SHA256) instead of plaintext `ADMIN_PASSWORD`.
   - Set `GEMINI_API_KEY` in a secure secret manager (never in frontend code or git).
   - Set `DEBUG=false` and restrict `CORS_ORIGINS` to your production HTTPS domain.
2. **Database Upgrade:**
   - Replace `sqlite:///./smartcare.db` with a managed PostgreSQL connection string (`DATABASE_URL=postgresql+psycopg://...`).
   - Enable automated encrypted daily backups.
3. **HTTPS / TLS & Reverse Proxy:**
   - Serve the built frontend (`npm run build` -> `dist/`) and FastAPI backend (`uvicorn app.main:app --workers 4`) behind Nginx, Caddy, or a cloud load balancer with valid TLS certificates.
   - HTTPS is required for both **PWA installation** and **browser Microphone (Speech-to-Text)** permissions in production.
4. **Monitoring & Logging:**
   - Monitor `/health` uptime.
   - Keep PII (patient names, phone numbers, symptoms) out of application server logs.
