import { useState } from 'react';
import { ArrowLeft, ArrowRight, Save } from 'lucide-react';

const steps = [
  'Identitas & Anamnesis',
  'Pemeriksaan',
  'Tindakan Terapi',
  'Evaluasi',
];

const therapyOptions = [
  'Akupuntur Wajah',
  'Akupuntur Slimming',
  'Akupuntur Tubuh',
  'Bekam',
  'Massage Full Body + Totok Wajah',
  'Totok Wajah',
  'Massage Full Body',
];

const initialForm = {
  serviceDate: '',
  consent: false, patientSignedName: '', practitionerSignedName: '', completeRecord: false,
  fullName: '',
  age: '',
  phone: '',
  address: '',
  firstVisitDate: '',
  chiefComplaint: '',
  sinceWhen: '',
  painLevel: '',
  complaintLocation: '',
  associatedComplaint: '',
  medicalHistory: '',
  allergies: '',
  medications: '',
  previousTherapy: '',
  bloodPressure: '',
  pulse: '',
  temperature: '',
  physicalExam: '',
  pulseTongueExam: '',
  diagnosis: '',
  therapies: [],
  electroacupuncture: '',
  moxibustion: '',
  acupuncturePoints: '',
  needleCount: '',
  therapyDuration: '',
  additionalTreatment: '',
  responseAfterTherapy: '',
  nextTherapyDate: '',
  complaintChanges: '',
  patientEducation: '',
  sideEffects: '',
};

function InputField({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false,
  min,
  max,
  unit,
  className = '',
}) {
  return (
    <label className={`wizard-field ${className}`}>
      <span className="wizard-field-label">{label}</span>
      <span className={`wizard-input-wrap${unit ? ' has-unit' : ''}`}>
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          min={min}
          max={max}
        />
        {unit && <span className="wizard-input-unit">{unit}</span>}
      </span>
    </label>
  );
}

function TextAreaField({ label, name, value, onChange, placeholder, required = false }) {
  return (
    <label className="wizard-field">
      <span className="wizard-field-label">{label}</span>
      <textarea
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
      />
    </label>
  );
}

function RadioGroup({ label, name, value, onChange, options }) {
  return (
    <fieldset className="wizard-choice-group">
      <legend>{label}</legend>
      <div className="wizard-choice-options">
        {options.map((option) => (
          <label className="wizard-choice" key={option.value}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={onChange}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function MedicalRecordForm({ onCancel, onSave, initialData, busy = false }) {
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState(() => ({
    ...initialForm,
    ...initialData,
    therapies: initialData?.therapies ?? [],
  }));
  const [formError, setFormError] = useState('');

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((current) => ({ ...current, [name]: type==='checkbox'?checked:value }));
    setFormError('');
  };

  const toggleTherapy = (therapy) => {
    setFormData((current) => ({
      ...current,
      therapies: current.therapies.includes(therapy)
        ? current.therapies.filter((item) => item !== therapy)
        : [...current.therapies, therapy],
    }));
    setFormError('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if(busy)return;
    if (step===0 && (!formData.fullName.trim() || !formData.serviceDate || !formData.chiefComplaint.trim())) {
      setFormError('Nama, tanggal pelayanan, dan keluhan utama wajib diisi.');return;
    }
    if (step < steps.length - 1) {
      if (step === 2 && formData.therapies.length === 0) {
        setFormError('Pilih minimal satu jenis terapi.');
        return;
      }

      setStep((current) => current + 1);
      setFormError('');
      return;
    }

    if(formData.completeRecord && (!formData.consent || !formData.patientSignedName.trim() || !formData.practitionerSignedName.trim())) {
      setFormError('Konfirmasi persetujuan dan nama pasien serta terapis sebelum menyelesaikan.');return;
    }
    onSave(formData);
  };

  return (
    <section className="medical-record-page" aria-label="Catat rekam medis">
      <div className="medical-record-heading">
        <button
          type="button"
          className="wizard-back-link"
          onClick={onCancel}
          aria-label="Kembali ke daftar rekam medis"
        >
          <ArrowLeft size={20} />
        </button>
        <h2>Catat Rekam Medis</h2>
      </div>

      <form className="medical-record-wizard" onSubmit={handleSubmit}>
        <div className="wizard-stepper" aria-label="Tahapan pengisian">
          {steps.map((label, index) => {
            const isCurrent = step === index;
            const isComplete = step > index;

            return (
              <button
                type="button"
                className={`wizard-step${isCurrent ? ' current' : ''}${isComplete ? ' complete' : ''}`}
                key={label}
                onClick={() => {
                  if (index < step) {
                    setStep(index);
                    setFormError('');
                  }
                }}
                disabled={index > step}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <span className="wizard-step-number">{index + 1}</span>
                <span className="wizard-step-label">{label}</span>
              </button>
            );
          })}
        </div>

        <div className={`wizard-content wizard-content-step-${step + 1}`}>
          {step === 0 && (
            <div className="wizard-two-panels">
              <section className="wizard-form-panel">
                <h3>Identitas</h3>
                <div className="wizard-field-grid identity-fields">
                  <InputField label="Tanggal pelayanan" name="serviceDate" type="date" value={formData.serviceDate} onChange={updateField} required/>
                  <InputField
                    label="Nama lengkap"
                    name="fullName"
                    value={formData.fullName}
                    onChange={updateField}
                    placeholder="Isi nama lengkap disini...."
                    required
                  />
                  <InputField
                    label="Umur"
                    name="age"
                    value={formData.age}
                    onChange={updateField}
                    placeholder="Isi umur disini...."
                    type="number"
                    min="0"
                  />
                  <InputField
                    label="Nomor HP"
                    name="phone"
                    value={formData.phone}
                    onChange={updateField}
                    placeholder="Isi nomor hp disini...."
                    type="tel"
                  />
                  <InputField
                    label="Alamat"
                    name="address"
                    value={formData.address}
                    onChange={updateField}
                    placeholder="Isi alamat disini...."
                    className="wizard-field-full"
                  />
                  <InputField
                    label="Tanggal kunjungan pertama"
                    name="firstVisitDate"
                    value={formData.firstVisitDate}
                    onChange={updateField}
                    placeholder="Isi tanggal kunjungan pertama disini...."
                    type="date"
                    className="wizard-field-full"
                  />
                </div>
              </section>

              <section className="wizard-form-panel">
                <h3>Anamnesis</h3>
                <div className="wizard-field-grid">
                  <InputField
                    label="Keluhan utama"
                    name="chiefComplaint"
                    value={formData.chiefComplaint}
                    onChange={updateField}
                    placeholder="Isi keluhan utama disini...."
                    required
                    className="wizard-field-full"
                  />
                  <InputField
                    label="Sejak kapan"
                    name="sinceWhen"
                    value={formData.sinceWhen}
                    onChange={updateField}
                    placeholder="Isi sejak kapan disini...."
                  />
                  <InputField
                    label="Tingkat nyeri"
                    name="painLevel"
                    value={formData.painLevel}
                    onChange={updateField}
                    placeholder="Skala 0–10"
                    type="number"
                    min="0"
                    max="10"
                  />
                  <InputField
                    label="Lokasi keluhan"
                    name="complaintLocation"
                    value={formData.complaintLocation}
                    onChange={updateField}
                    placeholder="Isi lokasi keluhan disini...."
                  />
                  <InputField
                    label="Keluhan penyerta"
                    name="associatedComplaint"
                    value={formData.associatedComplaint}
                    onChange={updateField}
                    placeholder="Isi keluhan penyerta disini...."
                  />
                  <InputField
                    label="Riwayat penyakit terdahulu"
                    name="medicalHistory"
                    value={formData.medicalHistory}
                    onChange={updateField}
                    placeholder="Isi riwayat penyakit disini...."
                  />
                  <InputField
                    label="Riwayat alergi"
                    name="allergies"
                    value={formData.allergies}
                    onChange={updateField}
                    placeholder="Isi riwayat alergi disini...."
                  />
                  <InputField
                    label="Obat yang dikonsumsi"
                    name="medications"
                    value={formData.medications}
                    onChange={updateField}
                    placeholder="Isi obat yang sedang dikonsumsi disini...."
                    className="wizard-field-full"
                  />
                  <InputField
                    label="Riwayat terapi sebelumnya"
                    name="previousTherapy"
                    value={formData.previousTherapy}
                    onChange={updateField}
                    placeholder="Isi riwayat terapi sebelumnya disini...."
                    className="wizard-field-full"
                  />
                </div>
              </section>
            </div>
          )}

          {step === 1 && (
            <section className="wizard-form-panel wizard-form-panel-wide">
              <h3>Pemeriksaan</h3>
              <div className="wizard-exam-columns">
                <div className="wizard-field-grid wizard-stack-fields">
                  <InputField
                    label="Tekanan darah"
                    name="bloodPressure"
                    value={formData.bloodPressure}
                    onChange={updateField}
                    placeholder="Isi tekanan darah disini...."
                    unit="mmHg"
                  />
                  <InputField
                    label="Nadi"
                    name="pulse"
                    value={formData.pulse}
                    onChange={updateField}
                    placeholder="Isi nadi disini...."
                    type="number"
                    unit="x/menit"
                  />
                  <InputField
                    label="Suhu"
                    name="temperature"
                    value={formData.temperature}
                    onChange={updateField}
                    placeholder="Isi suhu tubuh disini...."
                    type="number"
                    unit="°C"
                  />
                  <TextAreaField
                    label="Pemeriksaan fisik"
                    name="physicalExam"
                    value={formData.physicalExam}
                    onChange={updateField}
                    placeholder="Tulis hasil pemeriksaan fisik disini...."
                  />
                </div>
                <div className="wizard-field-grid wizard-stack-fields">
                  <TextAreaField
                    label="Pemeriksaan nadi/lidah (apabila diperlukan)"
                    name="pulseTongueExam"
                    value={formData.pulseTongueExam}
                    onChange={updateField}
                    placeholder="Tuliskan hasil pemeriksaan disini...."
                  />
                  <TextAreaField
                    label="Diagnosis kerja/diagnosis TCM"
                    name="diagnosis"
                    value={formData.diagnosis}
                    onChange={updateField}
                    placeholder="Tuliskan diagnosis disini...."
                  />
                </div>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="wizard-form-panel wizard-form-panel-wide">
              <h3>Tindakan terapi</h3>
              <div className="wizard-treatment-columns">
                <div className="wizard-treatment-left">
                  <fieldset className="wizard-choice-group therapy-type-group">
                    <legend>Jenis terapi</legend>
                    <div className="therapy-options">
                      {therapyOptions.map((therapy) => (
                        <label className="wizard-choice" key={therapy}>
                          <input
                            type="checkbox"
                            checked={formData.therapies.includes(therapy)}
                            onChange={() => toggleTherapy(therapy)}
                          />
                          <span>{therapy}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <TextAreaField
                    label="Titik akupuntur"
                    name="acupuncturePoints"
                    value={formData.acupuncturePoints}
                    onChange={updateField}
                    placeholder="Isi titik akupuntur disini...."
                  />
                  <div className="wizard-field-grid treatment-metrics">
                    <InputField
                      label="Jumlah jarum"
                      name="needleCount"
                      value={formData.needleCount}
                      onChange={updateField}
                      placeholder="Contoh: 10"
                      type="number"
                      min="0"
                    />
                    <InputField
                      label="Durasi terapi"
                      name="therapyDuration"
                      value={formData.therapyDuration}
                      onChange={updateField}
                      placeholder="Contoh: 30 menit"
                    />
                  </div>
                </div>
                <div className="wizard-treatment-right">
                  <RadioGroup
                    label="Electroacupuncture"
                    name="electroacupuncture"
                    value={formData.electroacupuncture}
                    onChange={updateField}
                    options={[
                      { value: 'ya', label: 'Iya' },
                      { value: 'tidak', label: 'Tidak' },
                    ]}
                  />
                  <RadioGroup
                    label="Moxibustion"
                    name="moxibustion"
                    value={formData.moxibustion}
                    onChange={updateField}
                    options={[
                      { value: 'ya', label: 'Iya' },
                      { value: 'tidak', label: 'Tidak' },
                    ]}
                  />
                  <TextAreaField
                    label="Tindakan tambahan"
                    name="additionalTreatment"
                    value={formData.additionalTreatment}
                    onChange={updateField}
                    placeholder="Tuliskan tindakan tambahan disini...."
                  />
                </div>
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="wizard-form-panel wizard-form-panel-wide">
              <h3>Evaluasi</h3>
              <div className="wizard-exam-columns">
                <div className="wizard-field-grid wizard-stack-fields">
                  <TextAreaField
                    label="Respons pasien setelah terapi"
                    name="responseAfterTherapy"
                    value={formData.responseAfterTherapy}
                    onChange={updateField}
                    placeholder="Masukkan respon pasien disini...."
                  />
                  <TextAreaField
                    label="Perubahan keluhan"
                    name="complaintChanges"
                    value={formData.complaintChanges}
                    onChange={updateField}
                    placeholder="Masukkan perubahan keluhan disini...."
                  />
                  <TextAreaField
                    label="Efek samping / reaksi"
                    name="sideEffects"
                    value={formData.sideEffects}
                    onChange={updateField}
                    placeholder="Masukkan efek samping / keluhan disini...."
                  />
                </div>
                <div className="wizard-field-grid wizard-stack-fields">
                  <InputField
                    label="Rencana Terapi Berikutnya"
                    name="nextTherapyDate"
                    value={formData.nextTherapyDate}
                    onChange={updateField}
                    placeholder="Pilih tanggal disini"
                    type="date"
                  />
                  <TextAreaField
                    label="Edukasi pasien"
                    name="patientEducation"
                    value={formData.patientEducation}
                    onChange={updateField}
                    placeholder="Masukkan edukasi pasien disini...."
                  />
                </div>
              </div>
            </section>
          )}
        </div>

        {step===3&&<section className="wizard-form-panel" style={{marginBottom:16}}>
          <h3>Persetujuan dan validasi</h3>
          <label className="wizard-choice"><input type="checkbox" name="consent" checked={formData.consent} onChange={updateField}/> Persetujuan tindakan sudah diberikan</label>
          <div className="wizard-field-grid"><InputField label="Nama pasien" name="patientSignedName" value={formData.patientSignedName} onChange={updateField}/><InputField label="Nama terapis" name="practitionerSignedName" value={formData.practitionerSignedName} onChange={updateField}/></div>
          <label className="wizard-choice"><input type="checkbox" name="completeRecord" checked={formData.completeRecord} onChange={updateField}/> Selesaikan rekam medis setelah disimpan</label>
          <p className="live-muted">Jika belum selesai, catatan disimpan sebagai draf.</p>
        </section>}
        {formError && <p className="wizard-error" role="alert">{formError}</p>}

        <div className="wizard-actions">
          {step === 0 ? (
            <button type="button" className="wizard-cancel-button" onClick={onCancel}>
              Batal
            </button>
          ) : (
            <button
              type="button"
              className="wizard-cancel-button"
              onClick={() => {
                setStep((current) => current - 1);
                setFormError('');
              }}
            >
              <ArrowLeft size={14} />
              Kembali
            </button>
          )}

          <button type="submit" className="wizard-next-button" disabled={busy}>
            {step === steps.length - 1 ? (
              <>
                Simpan Rekam Medis
                <Save size={14} />
              </>
            ) : (
              <>
                Selanjutnya
                <ArrowRight size={14} />
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}

export default MedicalRecordForm;
