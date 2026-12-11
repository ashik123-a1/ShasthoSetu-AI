# ShasthoSetu AI — Security Policy & Audit Controls

## Implemented Security Controls

1. **Strict Explicit CORS Allowlist (`main.py`):** Wildcard `allow_origin_regex` removed; credentialed requests are restricted strictly to configured `SHASTHOSETU_CORS_ORIGINS`.
2. **OWASP HTTP Security Headers (`main.py`):** Every API response attaches `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
3. **Fail-Closed Per-Session CSRF Protection (`core/dependencies.py`, `routers/auth.py`, `routers/patient.py`, `routers/consultations.py`, `apps/web/src/lib/apiClient.ts`):** Every cookie-authenticated state-changing request (`POST`, `PUT`, `PATCH`, `DELETE`) — including universal checkout, AI/voice actions, and consultation room signaling — requires a valid `X-CSRF-Token` header verified via constant-time `secrets.compare_digest`. Missing or empty session CSRF tokens fail closed with `HTTP 403`.
4. **Server-Verified MCP RBAC (`routers/mcp_hub.py`, `services/mcp/care_record_mcp.py`):** `care-record-mcp` PHI/audit endpoints require an authenticated session + CSRF token and overwrite `requester_role` and `requester_user_id` strictly from the verified server session (caller role spoofing is impossible).
5. **Authenticated, Rate-Limited & Size-Bounded ML & Voice Endpoints (`routers/ai_inference.py`, `routers/ai_assistant.py`):** ML vision routes require `get_current_user`; voice transcription and image uploads enforce 64 KB chunked streaming capped at `10 MB` (`HTTP 413`) with per-IP SQLite rate limiting.
6. **Admin-Gated External Feed Sync (`routers/journal.py`):** `POST /v1/journal/sync` requires `ADMIN` role and enforces a 5-minute rate-limit cooldown.
7. **Persistent Multi-Worker Rate Limiting (`core/security.py`, `db/schema.sql`):** Scoped by `prefix + client_ip + sha256(identifier)` (honoring `X-Forwarded-For` only from trusted proxies) and persisted in SQLite (`rate_limit_buckets`) across restarts and workers.
8. **No URL Query Token Leakage (`core/dependencies.py`):** `?token=` query parameter support removed from `extract_raw_token`.
9. **Strict Doctor OCR Patient Binding (`routers/ai_ocr.py`):** Explicit `patient_profile_id` with appointment consent is required (`HTTP 422`).
10. **Safe Model Deserialization (`services/ml_inference.py`, `services/rag_engine.py`):** PyTorch checkpoints use `torch.load(..., weights_only=True)` with project-root path validation; `pickle.load` removed from `rag_engine.py`.
11. **Constant-Time Login & Anti-Enumeration (`core/security.py`, `routers/auth.py`):** Dummy Argon2id verification runs when an identifier is not found; registration conflicts return generic `409` messages inside `BEGIN IMMEDIATE` transactions.
12. **Fail-Safe Production-by-Default (`config.py`, `main.py`, `seeds/seed_demo.py`):** `SHASTHOSETU_ENV` defaults to `production`, `SHASTHOSETU_ALLOW_DEMO` defaults to `false`, and `SHASTHOSETU_SEED_DEMO` defaults to `false` unless explicitly opted in for local development or CI.
13. **PII-Redacted Immutable Audit Logs (`core/audit.py`):** Emails, phone numbers, and personal identifiers are automatically masked and SHA-256 hashed before storage in `audit_logs`.
14. **Zero-PHI Support Transaction-Only (`TNX Only`) Isolation (`routers/support.py`):** Support Desk inspects payment references (`TXN-...`, `DEMO-RCP-...`), gateway codes, and BDT amounts via `/v1/support/transactions` while clinical item titles, medicine SKUs, lab panel names, and consultation notes are permanently excluded (`HTTP 403`).
