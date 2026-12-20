import re
from datetime import date, datetime, timedelta
from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, StrictBool, model_validator

from .visit_stats import WIB, MONTHS, format_date, matched_month_windows


Count = Annotated[int, Field(strict=True, ge=0)]
SOURCE = {
    "id": "dashboard-summary",
    "title": "Ringkasan operasional backend Sehat Alami",
    "version": "v1",
}
METRIC_LABELS = {
    "total_bookings": "total booking",
    "scheduled_bookings": "booking terjadwal",
    "completed_bookings": "booking selesai",
    "cancelled_bookings": "booking batal",
    "present_bookings": "booking hadir",
    "absent_bookings": "booking tidak hadir",
    "attendance_pending": "booking dengan kehadiran tertunda",
    "completed_visits": "kunjungan selesai",
    "draft_medical_records": "rekam medis draf",
    "new_patients": "pasien baru terdaftar",
    "unique_customers": "pelanggan unik dengan kunjungan selesai",
    "new_visit_customers": "pelanggan kunjungan pertama",
    "returning_customers": "pelanggan kembali",
}
BOOKING_FIELDS = {
    "total_bookings": "total_today",
    "scheduled_bookings": "scheduled",
    "completed_bookings": "completed",
    "cancelled_bookings": "cancelled",
    "present_bookings": "present",
    "absent_bookings": "absent",
    "attendance_pending": "attendance_pending",
}
ADVICE_WORDS = re.compile(r"\b(?:saran|prioritas|diprioritaskan|diperbaiki|perbaiki|rekomendasi|strategi|insight|tingkatkan|meningkatkan|kembangkan|mengembangkan)\b")


class ContextModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class BookingContext(ContextModel):
    total_today: Count
    scheduled: Count
    completed: Count
    cancelled: Count
    present: Count
    absent: Count
    attendance_pending: Count


class ReminderContext(ContextModel):
    pending: Count
    sent: Count
    failed: Count
    upcoming_next_24_hours: Count


class VisitContext(ContextModel):
    completed_this_month: Count


class ServiceContext(ContextModel):
    total: Count
    active: Count
    inactive: Count


class PeriodContext(ContextModel):
    date_from: date
    date_to: date
    timezone: Literal["Asia/Jakarta"] = "Asia/Jakarta"

    @model_validator(mode="after")
    def check_range(self):
        if self.date_from > self.date_to:
            raise ValueError("Rentang tanggal konteks tidak valid")
        return self


class PeriodMetrics(ContextModel):
    total_bookings: Count | None = None
    scheduled_bookings: Count | None = None
    completed_bookings: Count | None = None
    cancelled_bookings: Count | None = None
    present_bookings: Count | None = None
    absent_bookings: Count | None = None
    completed_visits: Count | None = None
    draft_medical_records: Count | None = None
    new_patients: Count | None = None
    unique_customers: Count | None = None
    new_visit_customers: Count | None = None
    returning_customers: Count | None = None


class ServiceMetrics(ContextModel):
    name: str = Field(min_length=1, max_length=200)
    total_bookings: Count
    absent_bookings: Count
    completed_visits: Count


class PeriodSummary(ContextModel):
    period: PeriodContext
    metrics: PeriodMetrics
    services: list[ServiceMetrics] = Field(default_factory=list, max_length=200)


class PredictionSummary(ContextModel):
    run_id: str | None = Field(default=None, pattern=r"^[1-9]\d{0,18}$")
    model_version: str = Field(min_length=1, max_length=100)
    reference_date: date
    evaluated: Count
    potential: Count
    not_potential: Count
    total_patients: Count
    insufficient: Count | None = None
    failed: Count | None = None
    not_calculated: Count | None = None
    needs_refresh: StrictBool = False
    forecast_expired: StrictBool = False
    changed_patients: Count = 0
    newer_data_available: StrictBool = False
    latest_data_date: date | None = None
    target_start_date: date | None = None
    target_end_date: date | None = None
    observed_through: date | None = None
    evaluation_returned: Count | None = None
    evaluation_not_returned: Count | None = None
    evaluation_pending: Count | None = None
    priority_returned: Count | None = None
    priority_evaluated: Count | None = None
    generated_at: AwareDatetime | None = None
    is_simulated: StrictBool = False

    @model_validator(mode="after")
    def check_counts(self):
        if self.potential + self.not_potential != self.evaluated or self.evaluated > self.total_patients:
            raise ValueError("Jumlah prediksi tidak konsisten")
        if self.run_id and self.potential != (self.evaluated + 9) // 10:
            raise ValueError("Jumlah prioritas tidak konsisten dengan peringkat 10 persen")
        if self.target_start_date and self.target_start_date != self.reference_date + timedelta(days=1):
            raise ValueError("Awal periode prediksi tidak konsisten")
        if self.target_end_date and self.target_end_date != self.reference_date + timedelta(days=30):
            raise ValueError("Akhir periode prediksi tidak konsisten")
        for counts, expected in (
            ((self.insufficient, self.failed, self.not_calculated), self.total_patients - self.evaluated),
            ((self.evaluation_returned, self.evaluation_not_returned, self.evaluation_pending), self.evaluated),
        ):
            if all(value is not None for value in counts) and sum(counts) != expected:
                raise ValueError("Jumlah status prediksi tidak konsisten")
        if self.priority_evaluated is not None and (
            self.priority_evaluated > self.potential or (self.priority_returned or 0) > self.priority_evaluated
        ):
            raise ValueError("Jumlah evaluasi prioritas tidak konsisten")
        return self


class OperationalContext(ContextModel):
    timezone: Literal["Asia/Jakarta"] = "Asia/Jakarta"
    generated_at: AwareDatetime | None = None
    bookings: BookingContext | None = None
    reminders: ReminderContext | None = None
    visits: VisitContext | None = None
    services: ServiceContext | None = None
    period: PeriodContext | None = None
    metrics: PeriodMetrics | None = None
    period_summaries: list[PeriodSummary] = Field(default_factory=list, max_length=12)
    predictions: PredictionSummary | None = None
    is_simulated: StrictBool = False

    @model_validator(mode="after")
    def check_data(self):
        if (self.period is None) != (self.metrics is None):
            raise ValueError("period dan metrics harus dikirim bersama")
        if not any((self.bookings, self.reminders, self.visits, self.services, self.metrics,
                    self.period_summaries, self.predictions)):
            raise ValueError("Context harus memuat ringkasan operasional")
        return self


def backend_reply(context: OperationalContext, status: str, intent: str, answer: str, *, has_data=False) -> dict:
    return {
        "status": status,
        "intent": intent,
        "answer": answer,
        "sources": [SOURCE] if has_data else [],
        "is_simulated": context.is_simulated,
    }


def period_data(question: str, context: OperationalContext) -> tuple[str, dict, str | None]:
    question = re.sub(r"\b(bulan (?:ini|berjalan)) (?:sampai|hingga) hari ini\b", r"\1", question)
    today = context.generated_at.astimezone(WIB).date() if context.generated_at else datetime.now(WIB).date()
    start = today.replace(day=1)
    previous_end = start - timedelta(days=1)
    periods = {
        "hari ini": (today, today),
        "kemarin": (today - timedelta(days=1), today - timedelta(days=1)),
        "bulan ini": (start, today),
        "bulan lalu": (previous_end.replace(day=1), previous_end),
        "30 hari terakhir": (today - timedelta(days=29), today),
    }
    requested = [
        label for label, pattern in (
            ("hari ini", r"\bhari ini\b"),
            ("kemarin", r"\b(?<!bulan )kemarin\b"),
            ("bulan ini", r"\bbulan (?:ini|berjalan)\b"),
            ("bulan lalu", r"\bbulan (?:lalu|kemarin|sebelumnya)\b"),
            ("30 hari terakhir", r"\b(?:30|tiga puluh) hari terakhir\b"),
        ) if re.search(pattern, question)
    ]
    if not requested:
        return "", {}, "needs_clarification"
    if len(requested) > 1 or re.search(r"\b(?:bandingkan|dibanding|versus|bulan depan|minggu lalu|tahun lalu)\b", question):
        return "", {}, "insufficient_context"
    label = requested[0]
    date_from, date_to = periods[label]
    summary = find_summary(context, date_from, date_to)
    if summary:
        return (
            f"{format_date(date_from)}–{format_date(date_to)} WIB",
            summary.metrics.model_dump(exclude_none=True),
            None,
        )
    if context.period and context.period.date_from == date_from and (
        context.period.date_to == date_to or (label == "bulan ini" and context.period.date_to <= today)
    ):
        return (
            f"{format_date(date_from)}–{format_date(context.period.date_to)} WIB",
            context.metrics.model_dump(exclude_none=True),
            None,
        )
    if label == "hari ini" and context.bookings:
        metrics = {key: getattr(context.bookings, field) for key, field in BOOKING_FIELDS.items()}
        return f"{format_date(today)} WIB", metrics, None
    if label == "bulan ini" and context.visits:
        month = f"{MONTHS[today.month - 1]} {today.year}"
        return f"bulan {month} (kalender WIB)", {"completed_visits": context.visits.completed_this_month}, None
    return label + " (WIB)", {}, None


def find_summary(context: OperationalContext, date_from: date, date_to: date) -> PeriodSummary | None:
    return next((item for item in context.period_summaries
                 if (item.period.date_from, item.period.date_to) == (date_from, date_to)), None)


def comparison_report(context: OperationalContext, intent: str, question: str) -> tuple[dict, dict | None]:
    today = context.generated_at.astimezone(WIB).date() if context.generated_at else datetime.now(WIB).date()
    previous_window, current_window = matched_month_windows(today)
    previous = find_summary(context, *previous_window)
    current = find_summary(context, *current_window)
    if not previous or not current:
        return backend_reply(context, "insufficient_context", intent,
                             "Perbandingan memerlukan ringkasan dari kedua periode dengan rentang tanggal yang sesuai."), None
    before = previous.metrics.model_dump(exclude_none=True)
    after = current.metrics.model_dump(exclude_none=True)
    keys = ("total_bookings", "absent_bookings", "completed_visits", "unique_customers",
            "new_visit_customers", "returning_customers")
    lines = [
        "Perbandingan periode setara (WIB)",
        f"Bulan lalu: {format_date(previous_window[0])}–{format_date(previous_window[1])}.",
        f"Bulan ini: {format_date(current_window[0])}–{format_date(current_window[1])}.",
    ]
    changes = {}
    for key in keys:
        if key in before and key in after:
            changes[key] = after[key] - before[key]
            lines.append(f"• {METRIC_LABELS[key]}: {before[key]} → {after[key]} ({changes[key]:+d}).")
    for label, metric, denominator in (
        ("tingkat no-show", "absent_bookings", "total_bookings"),
        ("tingkat booking selesai", "completed_bookings", "total_bookings"),
        ("proporsi pelanggan kunjungan pertama", "new_visit_customers", "unique_customers"),
        ("proporsi pelanggan kembali", "returning_customers", "unique_customers"),
    ):
        if all(metric in item and denominator in item for item in (before, after)):
            percentages = [
                f"{item[metric] / item[denominator] * 100:.1f}%" if item[denominator] else "—"
                for item in (before, after)
            ]
            lines.append(f"• {label}: {percentages[0]} → {percentages[1]}.")
    if not changes:
        return backend_reply(context, "insufficient_context", intent, "Metrik kedua periode belum tersedia."), None
    old_services = {item.name: item for item in previous.services}
    new_services = {item.name: item for item in current.services}
    if old_services or new_services:
        lines.append("Rincian layanan (bulan lalu → bulan ini):")
        for name in sorted(old_services.keys() | new_services.keys()):
            old, new = old_services.get(name), new_services.get(name)
            values = [f"{label} {getattr(old, key, 0)} → {getattr(new, key, 0)}"
                      for key, label in (("total_bookings", "booking"), ("absent_bookings", "no-show"),
                                         ("completed_visits", "kunjungan selesai"))]
            lines.append(f"• {name}: " + ", ".join(values) + ".")
    priority = "Periksa konfirmasi dan pengingat booking"
    if changes.get("absent_bookings", 0) > 0:
        priority = "No-show meningkat: cek konfirmasi dan pengingat booking"
    elif changes.get("returning_customers", 0) < 0:
        priority = "Pelanggan kembali menurun: cek tindak lanjut yang telah disetujui"
    elif changes.get("completed_visits", 0) < 0:
        priority = "Kunjungan selesai menurun: cek status booking dan pencatatan"
    status = "answered" if all(key in changes for key in keys[:3]) else "partial_answer"
    if re.search(r"\b(?:per|tiap|setiap|masing-masing) layanan\b", question) and re.search(
        r"\bpelanggan (?:yang )?(?:baru|kembali)\b", question
    ):
        lines.append("Rincian pelanggan baru dan kembali per layanan belum tersedia; proporsi di atas untuk seluruh layanan.")
        status = "partial_answer"
    result = backend_reply(context, status, intent, "\n".join(lines), has_data=True)
    wants_advice = intent == "ringkasan_performa" or ADVICE_WORDS.search(question)
    return result, {"prioritas": priority, "perubahan": changes} if wants_advice else None


def answer_backend_context(
    question: str, intent: str, context: OperationalContext,
) -> tuple[dict | None, dict | None]:
    def missing(text):
        return backend_reply(context, "insufficient_context", intent, text), None

    prediction_question = (
        intent == "kunjungan_ulang" and re.search(
            r"\b(?:siapa|prediksi|potensial|berpotensi|potensi|peluang|daftar|pelanggan mana|skor)\b", question
        )
    ) or re.search(
        r"\b(?:prioritas tindak lanjut|evaluasi prediksi|hasil prediksi|tanggal acuan|prediksi kunjungan ulang)\b", question
    )
    if prediction_question:
        intent = "kunjungan_ulang"
        prediction = context.predictions
        if not prediction:
            return missing("Hasil model prediksi kunjungan ulang dari tim DS belum tersedia untuk tanggal yang diminta. Jalankan prediksi melalui halaman Potensi Pelanggan.")
        requested_dates = re.findall(r"\b\d{4}-\d{2}-\d{2}\b", question)
        if len(set(requested_dates)) > 1 or (requested_dates and prediction.reference_date.isoformat() not in requested_dates):
            return missing(f"Chatbot memakai hasil prediksi terakhir bertanggal {format_date(prediction.reference_date)}. Hasil untuk tanggal lain dapat diperiksa pada halaman Potensi Pelanggan.")
        start_date = prediction.target_start_date or prediction.reference_date + timedelta(days=1)
        end_date = prediction.target_end_date or prediction.reference_date + timedelta(days=30)
        lines = [
            f"Prediksi kunjungan ulang, tanggal acuan {format_date(prediction.reference_date)} (model {prediction.model_version}).",
            f"Periode target: {format_date(start_date)}–{format_date(end_date)}.",
            f"• Skor tersedia: {prediction.evaluated} dari {prediction.total_patients} pelanggan.",
            f"• Prioritas tindak lanjut: {prediction.potential} (10% skor tertinggi, dibulatkan ke atas).",
            f"• Skor lainnya: {prediction.not_potential}.",
        ]
        if prediction.run_id:
            lines.insert(1, f"Hasil #{prediction.run_id}.")
        if prediction.insufficient is not None:
            lines.append(f"• Riwayat belum cukup: {prediction.insufficient}. Gagal: {prediction.failed or 0}. Belum dihitung: {prediction.not_calculated or 0}.")
        if prediction.evaluation_pending is not None:
            lines.append(f"• Hasil aktual: {prediction.evaluation_returned or 0} kembali, {prediction.evaluation_not_returned or 0} tidak kembali, {prediction.evaluation_pending} menunggu evaluasi.")
            if prediction.observed_through:
                lines.append(f"Observasi dikonfirmasi sampai {format_date(prediction.observed_through)}.")
            if prediction.priority_evaluated:
                lines.append(f"Prioritas yang benar-benar kembali: {prediction.priority_returned} dari {prediction.priority_evaluated} yang sudah dievaluasi.")
        if prediction.needs_refresh:
            lines.append(f"Perlu perbarui prediksi: {prediction.changed_patients} riwayat berubah atau pelanggan ditambahkan pada tanggal acuan."
                         + (f" Data lebih baru tersedia hingga {format_date(prediction.latest_data_date)}." if prediction.newer_data_available and prediction.latest_data_date else ""))
        if prediction.forecast_expired:
            lines.append("Periode target sudah berakhir. Gunakan hasil ini untuk evaluasi historis dan perbarui tanggal acuan untuk tindak lanjut saat ini.")
        if prediction.is_simulated:
            lines.append("Model dilatih menggunakan data simulasi.")
        lines.append("Skor menentukan urutan tindak lanjut. Kunjungan ulang aktual dinilai setelah periode observasi mencukupi.")
        if re.search(r"\b(?:siapa|daftar|pelanggan mana)\b", question):
            lines.append("Daftar nama dan skor dapat dilihat pada halaman Potensi Pelanggan.")
        result = backend_reply(context, "answered" if prediction.evaluated else "insufficient_context", intent, "\n".join(lines), has_data=True)
        result["sources"] = [{"id": "prediction-summary", "title": "Ringkasan hasil model kunjungan ulang DS",
                              "version": prediction.model_version}]
        if prediction.evaluated and ADVICE_WORDS.search(question) and (
            not re.search(r"\b(?:berapa|jumlah|total)\b", question) or re.search(r"\b(?:saran|rekomendasi|diperbaiki|diprioritaskan)\b", question)
        ):
            return result, {"prioritas": "Tindak lanjut pelanggan sesuai persetujuan dan status prediksi"}
        return result, None

    if re.search(r"\bbulan (?:ini|berjalan)\b", question) and re.search(
        r"\bbulan (?:lalu|kemarin|sebelumnya)\b", question
    ) and intent in ("statistik_kunjungan", "ringkasan_performa", "kunjungan_ulang", "informasi_layanan"):
        return comparison_report(context, intent, question)

    quantitative = re.search(r"\b(?:berapa|jumlah|total|hitung|statistik|rekap|persentase|proporsi|rasio|tingkat)\b", question)
    service_question = bool(re.search(
        r"\b(?:per|tiap|setiap|masing-masing) layanan\b|\b(?:paling (?:banyak )?diminati|paling laris|"
        r"terpopuler|terlaris|layanan (?:mana|apa) yang paling banyak booking)\b", question
    ))
    if intent == "informasi_layanan" and re.search(
        r"\b(?:berapa|jumlah|total)\s+(?:banyak\s+)?(?:jenis\s+)?layanan\b", question
    ) and not re.search(r"\b(?:jam berapa|berapa jam|kapan)\b", question):
        if not context.services:
            return missing("Ringkasan backend belum memuat jumlah layanan.")
        s = context.services
        return backend_reply(
            context, "answered", intent,
            f"Katalog backend memuat {s.total} layanan, termasuk {s.active} aktif dan {s.inactive} tidak aktif.",
            has_data=True,
        ), None
    if intent == "booking" and re.search(r"\b(?:pengingat|reminder|notifikasi)\b", question) and re.search(
        r"\bberapa (?:menit|jam) sebelum\b|\bberapa menit\b", question
    ):
        return None, None
    if intent == "booking" and quantitative and re.search(r"\b(?:pengingat|reminder|notifikasi)\b", question):
        if not context.reminders:
            return missing("Ringkasan backend belum memuat status pengingat booking.")
        if re.search(r"\b(?:24 jam|berikutnya|ke depan|mendatang)\b", question):
            text = f"Ada {context.reminders.upcoming_next_24_hours} pengingat pending dalam 24 jam berikutnya."
        elif re.search(r"\b(?:hari ini|bulan|kemarin|minggu|tahun)\b", question):
            return missing("Ringkasan status pengingat belum memiliki filter untuk periode yang diminta.")
        else:
            r = context.reminders
            text = f"Status pengingat keseluruhan: {r.pending} pending, {r.sent} terkirim, dan {r.failed} gagal."
        return backend_reply(context, "answered", intent, text, has_data=True), None

    if ADVICE_WORDS.search(question) and re.search(r"\b(?:bisnis|operasional|performa|retensi|pelanggan kembali|kunjungan|booking)\b", question) and intent in ("statistik_kunjungan", "ringkasan_performa", "kunjungan_ulang"):
        if not quantitative and not service_question:
            intent = "ringkasan_performa"
        if not re.search(r"\b(?:bulan|hari|minggu|tahun|tanggal|kemarin)\b", question):
            question += " bulan ini"

    historical_return = intent == "kunjungan_ulang" and bool(quantitative and re.search(
        r"\b(?:pelanggan|pasien)\b", question
    ))
    if intent not in ("statistik_kunjungan", "ringkasan_performa") and not historical_return and not service_question and not (
        intent == "booking" and quantitative
    ):
        return None, None

    if service_question and not context.period_summaries:
        return missing("Ringkasan backend belum memuat rincian per layanan untuk periode yang diminta.")

    period, values, error = period_data(question, context)
    if error == "needs_clarification":
        return backend_reply(context, error, intent, "Periode mana yang ingin dilihat? Misalnya hari ini atau bulan ini."), None
    if error:
        return missing("Perbandingan memerlukan ringkasan dari kedua periode dengan rentang tanggal yang sesuai.")

    if service_question:
        summary = next((item for item in context.period_summaries
                        if period == f"{format_date(item.period.date_from)}–{format_date(item.period.date_to)} WIB"), None)
        if not summary:
            return missing("Ringkasan backend belum memuat rincian per layanan untuk periode yang diminta.")
        ranked = sorted(summary.services, key=lambda service: (-service.total_bookings, service.name))
        lines = [f"Periode {period}."]
        if not ranked:
            lines.append("Belum ada booking atau kunjungan layanan dalam periode ini.")
        else:
            lines.append("Rincian layanan menurut jumlah booking tercatat:")
            for service in ranked:
                lines.append(f"• {service.name}: {service.total_bookings} booking, "
                             f"{service.completed_visits} kunjungan selesai, {service.absent_bookings} no-show.")
                if re.search(r"\b(?:persen|persentase|tingkat)\b", question):
                    no_show = f"{service.absent_bookings / service.total_bookings * 100:.1f}%" if service.total_bookings else "—"
                    lines.append(f"  Tingkat no-show: {no_show}.")
        incomplete = bool(re.search(r"\bpelanggan (?:yang )?(?:baru|kembali)\b|\b(?:persen|persentase|tingkat)\b.*\bkunjungan selesai\b", question))
        if incomplete:
            lines.append("Rincian kelompok pelanggan atau tingkat booking selesai per layanan belum tersedia.")
        result = backend_reply(context, "partial_answer" if incomplete else "answered", intent, "\n".join(lines), has_data=True)
        if ADVICE_WORDS.search(question) and ranked:
            return result, {"prioritas": "Periksa pencatatan dan tindak lanjut layanan", "indikator": values}
        return result, None

    if re.search(r"\b(?:persen|persentase|proporsi|rasio|tingkat)\b", question):
        rates = []
        for pattern, metric, denominator, label, unit in (
            (r"\b(?:no[- ]show|tidak hadir|absen)\b", "absent_bookings", "total_bookings", "Tingkat no-show", "booking"),
            (r"\b(?:kunjungan|booking) selesai\b", "completed_bookings", "total_bookings", "Tingkat booking selesai", "booking"),
            (r"\b(?:pelanggan|pasien) baru\b", "new_visit_customers", "unique_customers", "Proporsi pelanggan kunjungan pertama", "pelanggan unik"),
            (r"\b(?:pelanggan|pasien) (?:yang )?kembali\b", "returning_customers", "unique_customers", "Proporsi pelanggan kembali", "pelanggan unik"),
            (r"\b(?:tingkat hadir|kehadiran|booking hadir)\b", "present_bookings", "total_bookings", "Tingkat booking hadir", "booking"),
        ):
            if re.search(pattern, question):
                rates.append((metric, denominator, label, unit))
        if not rates:
            return backend_reply(context, "needs_clarification", intent,
                                 "Persentase mana yang ingin dilihat? Misalnya no-show atau pelanggan kembali."), None
        lines = [f"Periode {period}."]
        unavailable = False
        for metric, denominator, label, unit in rates:
            if metric not in values or denominator not in values:
                unavailable = True
                lines.append(f"• {label}: data belum tersedia.")
                continue
            total = values[denominator]
            rate = f"{values[metric] / total * 100:.1f}%" if total else "belum dapat dihitung"
            lines.append(f"• {label}: {rate} ({values[metric]} dari {total} {unit}).")
        has_data = any(metric in values and denominator in values for metric, denominator, _, _ in rates)
        status = "partial_answer" if unavailable and has_data else "insufficient_context" if unavailable else "answered"
        return backend_reply(context, status, intent, "\n".join(lines), has_data=has_data), None

    summary = intent == "ringkasan_performa"
    required = set()
    if summary:
        required.update(("total_bookings", "absent_bookings", "completed_visits"))
        required.update(key for key in ("unique_customers", "new_visit_customers", "returning_customers") if key in values)
    else:
        for key, pattern in (
            ("absent_bookings", r"\b(?:tidak hadir|tidak datang|no[- ]show|absen)\b"),
            ("present_bookings", r"\b(?:booking hadir|kehadiran|yang hadir)\b"),
            ("cancelled_bookings", r"\b(?:batal|dibatalkan)\b"),
            ("scheduled_bookings", r"\b(?:terjadwal|dijadwalkan)\b"),
            ("completed_bookings", r"\bbooking (?:yang )?selesai\b"),
            ("completed_visits", r"\bkunjungan\b"),
            ("new_visit_customers", r"\b(?:pasien|pelanggan) baru\b"),
            ("returning_customers", r"\b(?:pasien|pelanggan) (?:yang )?(?:kembali|datang lagi|berulang)\b"),
        ):
            if re.search(pattern, question):
                required.add(key)
        if re.search(r"\b(?:pelanggan|pasien unik|orang|customer|pengunjung)\b", question) and not required.intersection(
            ("new_visit_customers", "returning_customers")
        ) and not re.search(r"\b(?:booking|reservasi)\b", question):
            required.add("unique_customers")
        if re.search(r"\b(?:booking|reservasi)\b", question) and (
            not required.intersection(BOOKING_FIELDS) or re.search(r"\b(?:total|jumlah) booking\b", question)
        ):
            required.add("total_bookings")
        if not required:
            return missing("Metrik yang diminta belum tersedia dalam ringkasan operasional backend.")
    included = {key: values[key] for key in METRIC_LABELS if key in required and key in values}
    unavailable = required - included.keys()
    missing_labels = [label for key, label in METRIC_LABELS.items() if key in unavailable]
    if not included:
        return missing(f"Ringkasan backend belum memuat {', '.join(missing_labels)} untuk {period}.")
    lines = [f"Periode {period}.", *(f"• {METRIC_LABELS[key]}: {value}" for key, value in included.items())]
    if missing_labels:
        lines.append(f"Data belum tersedia: {', '.join(missing_labels)}.")
    result = backend_reply(
        context, "partial_answer" if missing_labels else "answered",
        intent, "\n".join(lines), has_data=True,
    )
    wants_advice = ADVICE_WORDS.search(question) or (
        summary and re.search(r"\b(?:performa|kinerja|evaluasi)\b", question)
    )
    if not wants_advice:
        return result, None
    priority = (
        "Booking tidak hadir: cek konfirmasi dan pengingat booking"
        if included.get("absent_bookings", 0) else "Kelengkapan status booking dan kunjungan"
    )
    return result, {"prioritas": priority, "indikator": included}
