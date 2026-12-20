"""Run with AI_BASE_URL and AI_SERVICE_API_KEY in the local environment.
Uses exclusively synthetic operational requests. Never prints a secret or response body.
"""
import json
import os
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def main():
    base = os.environ.get("AI_BASE_URL", "").rstrip("/")
    key = os.environ.get("AI_SERVICE_API_KEY", "")
    parsed = urlsplit(base)
    if (parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password
            or parsed.path or parsed.query or parsed.fragment):
        raise SystemExit("AI_BASE_URL must be an HTTPS origin without credentials or paths")
    if not key:
        raise SystemExit("AI_SERVICE_API_KEY must be set in the environment")
    opener = build_opener(NoRedirect())
    failures = 0

    def check(label, path, status=200, body=None, authorized=True, validate=lambda _: True):
        nonlocal failures
        headers = {"Content-Type": "application/json"}
        if authorized:
            headers["X-API-Key"] = key
        data = json.dumps(body).encode() if body is not None else None
        try:
            with opener.open(Request(base + path, data=data, headers=headers), timeout=180) as response:
                actual = response.status
                payload = json.load(response)
        except HTTPError as exc:
            actual = exc.code
            payload = {}
        except (URLError, TimeoutError, ValueError):
            print(f"{label}: FAIL (network or invalid JSON)")
            failures += 1
            return
        ok = actual == status and validate(payload)
        print(f"{label}: {'PASS' if ok else 'FAIL'} (HTTP {actual})")
        failures += not ok

    check("Health", "/health", authorized=False,
          validate=lambda data: data.get("status") == "ok" and data.get("chat_configured") is True)
    check("Reject unauthorized", "/chat/answer", status=401, authorized=False,
          body={"question": "Apa saja layanan?"})
    check("Ready", "/ready",
          validate=lambda data: data.get("qwen_models_installed") is True and data.get("gemini_configured") is True)
    check("Reject invalid", "/chat/answer", status=422, body={})
    check("Out of scope", "/chat/answer", body={"question": "Buatkan saya kode Python"},
          validate=lambda data: data.get("status") == "out_of_scope")
    check("Qwen RAG and source", "/chat/answer",
          body={"question": "Berapa menit sebelum jadwal booking pengingat disiapkan?"},
          validate=lambda data: data.get("status") == "answered" and data.get("generation_provider") == "qwen"
          and any(item.get("id") == "demo-reminder" for item in data.get("sources", [])))
    check("Gemini recommendation", "/chat/answer",
          body={"question": "Bagaimana performa bisnis bulan ini dan apa yang perlu diprioritaskan?",
                "context": {"generated_at": "2026-12-08T12:00:00+07:00", "is_simulated": True,
                            "period": {"date_from": "2026-12-01", "date_to": "2026-12-08"},
                            "metrics": {"total_bookings": 20, "absent_bookings": 2, "completed_visits": 15}}},
          validate=lambda data: data.get("status") == "answered" and data.get("generation_provider") == "gemini")
    return int(failures != 0)


if __name__ == "__main__":
    sys.exit(main())
