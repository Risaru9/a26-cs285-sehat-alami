import json
import re
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from fractions import Fraction
from pathlib import Path


WIB = timezone(timedelta(hours=7))
MONTHS = (
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
)
DEMO_EVENTS = Path(__file__).with_name("demo_visit_events.json")
SOURCE = {
    "id": "demo-visit-events",
    "title": "Data dummy kunjungan Sehat Alami",
    "version": "demo-v3",
}
VISIT_METRICS = {"booking": "Booking", "visit_completed": "kunjungan selesai", "booking_no_show": "no-show"}
VISIT_RATES = {"visit_completed": "tingkat kunjungan selesai", "booking_no_show": "tingkat no-show"}
CUSTOMER_COHORTS = {"customer_new": "pelanggan baru", "customer_returning": "pelanggan kembali"}
CUSTOMER_RATES = {"customer_new": "proporsi pelanggan baru", "customer_returning": "proporsi pelanggan kembali"}


def format_date(day: date) -> str:
    return f"{day.day} {MONTHS[day.month - 1]} {day.year}"


def matched_month_windows(today: date) -> tuple[tuple[date, date], tuple[date, date]]:
    current_start = today.replace(day=1)
    previous_last_day = current_start - timedelta(days=1)
    cutoff = min(today.day, previous_last_day.day)
    return (
        (previous_last_day.replace(day=1), previous_last_day.replace(day=cutoff)),
        (current_start, current_start.replace(day=cutoff)),
    )


def service_visit_counts(
    previous: tuple[date, date], current: tuple[date, date]
) -> tuple[dict[str, Counter[str]], dict[str, Counter[str]]]:
    events = json.loads(DEMO_EVENTS.read_text(encoding="utf-8"))["events"]
    before: dict[str, Counter[str]] = defaultdict(Counter)
    after: dict[str, Counter[str]] = defaultdict(Counter)
    first_completed: dict[tuple[str, str], date] = {}
    counted_before: set[tuple[str, str]] = set()
    counted_after: set[tuple[str, str]] = set()
    for event in sorted(events, key=lambda event: event["day_offset"]):
        day = current[0] + timedelta(days=event["day_offset"])
        service, customer = event.get("service"), event.get("customer_key")
        cohort_key = (service, customer) if service and customer else None
        first_visit = None
        if cohort_key and event["event_type"] == "visit_completed":
            first_visit = first_completed.setdefault(cohort_key, day)

        if previous[0] <= day <= previous[1]:
            counts, counted, period_start = before, counted_before, previous[0]
        elif current[0] <= day <= current[1]:
            counts, counted, period_start = after, counted_after, current[0]
        else:
            continue
        service = service or "Tanpa layanan tercatat"
        counts[service]["booking"] += 1
        counts[service][event["event_type"]] += 1
        if cohort_key and first_visit is not None and cohort_key not in counted:
            cohort = "customer_returning" if first_visit < period_start else "customer_new"
            counts[service][cohort] += 1
            counted.add(cohort_key)
    return before, after


def visit_rate(counts: dict[str, int], metric: str) -> Fraction | None:
    bookings = counts.get("booking", 0)
    return Fraction(counts.get(metric, 0), bookings) if bookings else None


def customer_share(counts: dict[str, int], metric: str) -> Fraction | None:
    customers = sum(counts.get(cohort, 0) for cohort in CUSTOMER_COHORTS)
    return Fraction(counts.get(metric, 0), customers) if customers else None


def rate_direction(before: Fraction | None, after: Fraction | None) -> str:
    if before is None or after is None:
        return "belum bisa dibandingkan"
    return "naik" if after > before else "turun" if after < before else "tetap"


def percentage_value(rate: Fraction) -> str:
    return f"{float(rate * 100):.1f}".rstrip("0").rstrip(".").replace(".", ",")


def format_rate_comparison(before: Fraction | None, after: Fraction | None) -> str:
    before_text = "—" if before is None else f"{percentage_value(before)}%"
    after_text = "—" if after is None else f"{percentage_value(after)}%"
    direction = rate_direction(before, after)
    if before is not None and after is not None and before != after:
        difference = percentage_value(abs(after - before))
        direction = f"{direction} {difference if difference != '0' else '<0,1'} poin persentase"
    return f"{before_text} → {after_text} ({direction})"


def visit_comparison_lines(
    before: dict[str, Counter[str]], after: dict[str, Counter[str]]
) -> list[str]:
    lines = ["Booking, kunjungan selesai, dan no-show (bulan lalu → bulan ini)"]
    for service in sorted(before.keys() | after.keys()):
        past, present = before.get(service, {}), after.get(service, {})
        changes = "; ".join(
            f"{label} {past.get(metric, 0)} → {present.get(metric, 0)}"
            for metric, label in VISIT_METRICS.items()
        )
        lines.append(f"• {service}: {changes}.")
        rates = "; ".join(
            f"{label} {format_rate_comparison(visit_rate(past, metric), visit_rate(present, metric))}"
            for metric, label in VISIT_RATES.items()
        )
        lines.append("  " + rates + ".")
        if service != "Tanpa layanan tercatat":
            cohorts = "; ".join(
                f"{label} {past.get(metric, 0)} → {present.get(metric, 0)}"
                for metric, label in CUSTOMER_COHORTS.items()
            )
            lines.append("  " + cohorts + ".")
            shares = "; ".join(
                f"{label} {format_rate_comparison(customer_share(past, metric), customer_share(present, metric))}"
                for metric, label in CUSTOMER_RATES.items()
            )
            lines.append("  " + shares + ".")
    if before or after:
        lines.append("Tingkat kehadiran memakai jumlah booking. Proporsi pelanggan memakai total pelanggan unik "
                     "dengan kunjungan selesai untuk layanan itu. Tanda — berarti penyebutnya nol.")
        lines.append(
            "Pelanggan dihitung sekali per layanan per periode. Baru berarti pertama kali menyelesaikan "
            "kunjungan untuk layanan itu dalam riwayat dummy pada periode ini. Kembali berarti sudah pernah menyelesaikannya sebelum periode."
        )
    else:
        lines.append("Belum ada booking dalam kedua periode ini.")
    return lines


def booking_events(month_start: date, start: date, end: date) -> list[dict]:
    events = json.loads(DEMO_EVENTS.read_text(encoding="utf-8"))["events"]
    first_offset = (start - month_start).days
    last_offset = (end - month_start).days
    return [event for event in events if first_offset <= event["day_offset"] <= last_offset]


def count_monthly_visits(today: date) -> tuple[int, int]:
    month_start = today.replace(day=1)
    completed = [
        event["customer_key"]
        for event in booking_events(month_start, month_start, today)
        if event["event_type"] == "visit_completed"
    ]
    return len(set(completed)), len(completed)


def answer_visit_stats(question: str) -> dict:
    normalized = " ".join(question.casefold().split())
    if (
        re.search(r"\bbulan (?:ini|berjalan)\b", normalized)
        and re.search(r"\bbulan (?:lalu|kemarin|sebelumnya)\b", normalized)
        and re.search(r"\b(?:per|tiap|setiap|masing-masing) layanan\b", normalized)
        and re.search(r"\b(?:booking|kunjungan selesai|no[- ]show|pelanggan (?:yang )?(?:baru|kembali))\b", normalized)
    ):
        previous, current = matched_month_windows(datetime.now(WIB).date())
        lines = [
            f"Bulan lalu: {format_date(previous[0])}–{format_date(previous[1])} WIB.",
            f"Bulan ini: {format_date(current[0])}–{format_date(current[1])} WIB.",
            *visit_comparison_lines(*service_visit_counts(previous, current)),
        ]
        return {"status": "answered", "answer": "\n".join(lines), "sources": [SOURCE], "is_simulated": True}

    if (
        not re.search(r"\bbulan (?:ini|berjalan)\b", normalized)
        or not re.search(r"\b(?:pelanggan|pasien|orang|pengunjung|kunjungan)\b", normalized)
        or re.search(
            r"\b(?:bulan (?:lalu|kemarin|depan|sebelumnya)|kunjungan ulang|omzet|omset|pendapatan|"
            r"yang batal|yang tidak (?:datang|hadir)|no[- ]show)\b",
            normalized,
        )
    ):
        return {
            "status": "insufficient_context",
            "answer": "Statistik demo tersedia untuk pelanggan unik dan kunjungan selesai pada bulan berjalan.",
            "sources": [],
            "is_simulated": True,
        }

    today = datetime.now(WIB).date()
    unique_customers, completed_visits = count_monthly_visits(today)
    month = MONTHS[today.month - 1]
    return {
        "status": "answered",
        "answer": (
            f"Dari 1 sampai {today.day} {month} {today.year} (WIB), data dummy mencatat "
            f"{unique_customers} pelanggan unik dari {completed_visits} kunjungan selesai."
        ),
        "sources": [SOURCE],
        "is_simulated": True,
    }
