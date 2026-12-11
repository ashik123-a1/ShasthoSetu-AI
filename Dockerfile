# ==============================================================================
# ShasthoSetu AI — Multi-Stage Production Dockerfile
# Targets:
#   - api : FastAPI + SQLite WAL + Hybrid RAG + LangGraph + MCP backend (:8000)
#   - web : React 19 + Vite 6 code-split SPA behind Nginx reverse proxy (:80)
# ==============================================================================

FROM python:3.12-slim AS api

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app/services/api/src:/app \
    SHASTHOSETU_ENV=production \
    SHASTHOSETU_ALLOW_DEMO=false \
    SHASTHOSETU_SEED_DEMO=false

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt /app/requirements.txt
COPY services/api/requirements.txt /app/services/api/requirements.txt
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r /app/requirements.txt

COPY services /app/services
COPY SHASTHOSETU_FINAL_DATASET_MODEL_AUDIT /app/SHASTHOSETU_FINAL_DATASET_MODEL_AUDIT
COPY testingmainapps /app/testingmainapps

RUN mkdir -p /app/services/api/data/rag_index /app/services/api/data/vault/ocr

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8000/v1/health || exit 1

CMD ["python", "-m", "uvicorn", "shasthosetu_api.main:app", "--host", "0.0.0.0", "--port", "8000"]


FROM node:20-alpine AS web-builder

WORKDIR /web
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci
COPY apps/web ./
RUN npm run typecheck && npm run build


FROM nginx:1.27-alpine AS web

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=web-builder /web/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
