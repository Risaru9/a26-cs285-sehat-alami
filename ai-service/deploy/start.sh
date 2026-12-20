#!/usr/bin/env bash
set -euo pipefail
# Secrets must be injected by the host, not baked into the container.
export APP_ENV=production CHAT_PROVIDER=hybrid
export OLLAMA_HOST=127.0.0.1:11434
export OLLAMA_BASE_URL=http://127.0.0.1:11434
export OLLAMA_NO_CLOUD=1
export OLLAMA_MODELS=/home/app/.ollama/models
export OLLAMA_MAX_LOADED_MODELS=1 OLLAMA_NUM_PARALLEL=1
export OLLAMA_CHAT_MODEL=qwen2.5:1.5b-instruct-q4_K_M

python - <<'PY'
import os, re
key = os.getenv("AI_SERVICE_API_KEY", "")
if not re.fullmatch(r"[!-~]{32,}", key):
    raise SystemExit("AI_SERVICE_API_KEY must contain at least 32 printable ASCII characters without spaces")
if not os.getenv("GEMINI_API_KEY", "").strip():
    raise SystemExit("GEMINI_API_KEY must be supplied by the hosting secret manager")
port = os.getenv("PORT", "7860")
if not port.isdigit() or not 1 <= int(port) <= 65535:
    raise SystemExit("Invalid PORT")
PY

ollama_pid=""
api_pid=""
cleanup() {
    for pid in "$api_pid" "$ollama_pid"; do
        if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; fi
    done
    for pid in "$api_pid" "$ollama_pid"; do
        if [[ -n "$pid" ]]; then wait "$pid" 2>/dev/null || true; fi
    done
}
trap cleanup EXIT
trap 'exit 143' TERM
trap 'exit 130' INT

# Do not expose the unauthenticated Ollama daemon to the network.
ollama serve &
ollama_pid=$!
for ((i=0; i<60; i++)); do
    if ollama list >/dev/null 2>&1; then break; fi
    if ! kill -0 "$ollama_pid" 2>/dev/null; then
        echo "Ollama exited during startup" >&2
        exit 1
    fi
    sleep 1
done
ollama list >/dev/null
ollama show "$OLLAMA_CHAT_MODEL" >/dev/null
ollama show qwen3-embedding:0.6b >/dev/null

# One worker limits duplicated local model and FAISS memory usage.
python -m uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-7860}" --workers 1 --no-access-log &
api_pid=$!
# Stop the container if either required process dies; do not serve partial readiness.
wait -n "$ollama_pid" "$api_pid" || exit $?
exit 1
