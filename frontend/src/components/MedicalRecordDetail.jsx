import { ArrowLeft, FileText } from 'lucide-react';

const valueOrFallback = (value) => value === 0 ? '0' : value || 'Belum tercatat';

const formatDate = (value) => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00`));
};

const formatChoice = (value) => {
  if (value === 'ya') {
    return 'Iya';
  }
  if (value === 'tidak') {
    return 'Tidak';
  }
  return value;
};

function DetailSection({ title, rows }) {
  return (
    <section className="medical-detail-section">
      <h3>{title}</h3>
      <dl>
        {rows.map(([label, value]) => (
          <div className="medical-detail-row" key={label}>
            <dt>{label}</dt>
            <span aria-hidden="true">:</span>
            <dd>{valueOrFallback(formatDate(formatChoice(value)))}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function MedicalRecordDetail({ patient, visit, onBack, onEdit }) {
  const details = visit.details ?? {};
  const therapies = Array.isArray(details.therapies)
    ? details.therapies.join(', ')
    : details.therapies;
  const recordNumber = patient.patient_code || String(patient.id);

  return (
    <section className="medical-detail-page" aria-label="Detail rekam medis">
      <div className="medical-detail-heading">
        <div className="medical-detail-title">
          <button
            type="button"
            className="medical-detail-back"
            onClick={onBack}
            aria-label="Kembali ke riwayat rekam medis"
          >
            <ArrowLeft size={20} />
          </button>
          <h2>Detail Rekam Medis</h2>
        </div>
        <div className="medical-detail-actions">
          {onEdit && <button type="button" onClick={onEdit}>Edit</button>}
          <button type="button" onClick={() => window.print()}>Cetak</button>
        </div>
      </div>

      <article className="medical-detail-document">
        <header className="medical-document-header">
          <div className="medical-document-brand">
            <FileText size={40} aria-hidden="true" />
            <div>
              <h3>Akupuntur Sehat Alami</h3>
              <p>Rekam Medis Pasien</p>
            </div>
          </div>
          <strong>NO RM : {recordNumber}</strong>
        </header>

        <div className="medical-document-grid">
          <div className="medical-document-column">
            <DetailSection
              title="Identitas"
              rows={[
                ['Nama lengkap', details.fullName || patient.name],
                ['Umur', details.age ? `${details.age} Tahun` : '—'],
                ['Nomor HP', details.phone || patient.phone],
                ['Alamat', details.address],
                ['Jadwal kunjungan pertama', formatDate(details.firstVisitDate)],
              ]}
            />
            <DetailSection
              title="Anamnesis"
              rows={[
                ['Keluhan utama', details.chiefComplaint || visit.complaint],
                ['Sejak kapan', details.sinceWhen],
                ['Tingkat nyeri', details.painLevel],
                ['Lokasi keluhan', details.complaintLocation],
                ['Keluhan penyerta', details.associatedComplaint],
                ['Riwayat penyakit terdahulu', details.medicalHistory],
                ['Riwayat alergi', details.allergies],
                ['Obat yang dikonsumsi', details.medications],
                ['Riwayat terapi sebelumnya', details.previousTherapy],
              ]}
            />
          </div>

          <div className="medical-document-column">
            <DetailSection
              title="Pemeriksaan"
              rows={[
                ['Tekanan Darah', details.bloodPressure && `${details.bloodPressure} mmHg`],
                ['Nadi', details.pulse && `${details.pulse} x/menit`],
                ['Suhu', details.temperature && `${details.temperature} °C`],
                ['Pemeriksaan Fisik', details.physicalExam],
                ['Pemeriksaan Nadi/Lidah', details.pulseTongueExam],
                ['Diagnosis Kerja / TCM', details.diagnosis],
              ]}
            />
            <DetailSection
              title="Tindakan Terapi"
              rows={[
                ['Jenis Terapi', therapies || visit.treatment],
                ['Titik Akupuntur', details.acupuncturePoints],
                ['Jumlah Jarum', details.needleCount],
                ['Durasi Terapi', details.therapyDuration],
                ['Electroacupuncture', details.electroacupuncture],
                ['Moxibustion', details.moxibustion],
                ['Tindakan Tambahan', details.additionalTreatment || visit.handling],
              ]}
            />
            <DetailSection
              title="Evaluasi"
              rows={[
                ['Respons Pasien Setelah Terapi', details.responseAfterTherapy],
                ['Perubahan Keluhan', details.complaintChanges],
                ['Efek Samping / Reaksi', details.sideEffects],
                ['Rencana Terapi Berikutnya', details.nextTherapyDate],
                ['Edukasi Pasien', details.patientEducation],
              ]}
            />
          </div>
        </div>
      </article>
    </section>
  );
}

export default MedicalRecordDetail;
