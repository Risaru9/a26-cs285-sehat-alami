# Deploy only the AE service; model weights are public upstream Ollama models.
# Override OLLAMA_IMAGE with a tested tag/digest for repeatable releases.
ARG OLLAMA_IMAGE=ollama/ollama:latest
FROM ${OLLAMA_IMAGE} AS ollama_dist
# Retain the CPU backends, not the large optional GPU runtimes.
RUN rm -rf /usr/lib/ollama/cuda_v* /usr/lib/ollama/rocm* /usr/lib/ollama/vulkan /usr/lib/ollama/cuda_jetpack* /usr/lib/ollama/mlx_cuda*

FROM python:3.11-slim-trixie
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PIP_NO_CACHE_DIR=1 \
    HOME=/home/app OLLAMA_HOST=127.0.0.1:11434 OLLAMA_MODELS=/home/app/.ollama/models \
    OLLAMA_NO_CLOUD=1 OLLAMA_MAX_LOADED_MODELS=1 OLLAMA_NUM_PARALLEL=1 \
    APP_ENV=production CHAT_PROVIDER=hybrid OLLAMA_BASE_URL=http://127.0.0.1:11434 \
    OLLAMA_CHAT_MODEL=qwen2.5:1.5b-instruct-q4_K_M PORT=7860
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl tini libstdc++6 libgomp1 libopenblas0-pthread libvulkan1 \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 1000 app && useradd --uid 1000 --gid 1000 --create-home app \
    && install -d -o app -g app /app /home/app/.ollama/models
COPY --from=ollama_dist /usr/bin/ollama /usr/local/bin/ollama
COPY --from=ollama_dist /usr/lib/ollama /usr/lib/ollama
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
USER app
# Download model weights at build time, never on every cold start.
RUN set -eu; ollama serve >/tmp/ollama-build.log 2>&1 & pid=$!; \
    trap 'kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true' EXIT; \
    for i in $(seq 1 60); do if ollama list >/dev/null 2>&1; then break; fi; if ! kill -0 "$pid" 2>/dev/null; then cat /tmp/ollama-build.log; exit 1; fi; sleep 1; done; \
    ollama list >/dev/null; ollama pull qwen2.5:1.5b-instruct-q4_K_M; ollama pull qwen3-embedding:0.6b; \
    ollama show qwen2.5:1.5b-instruct-q4_K_M >/dev/null; ollama show qwen3-embedding:0.6b >/dev/null
COPY --chown=1000:1000 app/ ./app/
COPY --chown=1000:1000 deploy/start.sh ./deploy/start.sh
EXPOSE 7860
# The host platform may override PORT (e.g. Render).
ENTRYPOINT ["/usr/bin/tini","--","/bin/bash","/app/deploy/start.sh"]
