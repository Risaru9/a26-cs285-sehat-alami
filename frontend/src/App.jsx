import { useEffect, useState } from 'react';
import {
  Bell,
  CalendarDays,
  ChevronRight,
  CircleUserRound,
  FileText,
  Plus,
  Search,
  X,
} from 'lucide-react';
import MedicalRecordDetail from './components/MedicalRecordDetail';
import MedicalRecordForm from './components/MedicalRecordForm';
import ChatbotPage from './components/ChatbotPage';
import SettingsPage from './components/SettingsPage';
import PotentialCustomersPage from './components/PotentialCustomersPage';
import DashboardPage from './components/DashboardPage';
import CustomerDataPage from './components/CustomerDataPage';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import BookingPage from './components/BookingPage';
import BookingReminderPage from './components/BookingReminderPage';
import DashboardLayout from './layouts/DashboardLayout';
import './App.css';

const patients = [
  { id: 1, name: 'Dewi Lestari', phone: '0812-3456-7890' },
  { id: 2, name: 'Budi Susanto', phone: '0813-9820-7112' },
  { id: 3, name: 'Novita', phone: '0823-1233-4577' },
  { id: 4, name: 'Rudy Hartanto', phone: '0825-3213-7809' },
];

const visitHistory = {
  1: [
    {
      id: '1-2026-11-09',
      date: '09 November 2026',
      treatment: 'Akupuntur Tubuh',
      complaint: 'Nyeri di bagian pinggang',
      handling: 'Terapi akupuntur tubuh dengan 10 jarum',
    },
  ],
  2: [
    {
      id: '2-2026-10-10',
      date: '10 Oktober 2026',
      treatment: 'Bekam',
      complaint: 'Badan pegal-pegal',
      handling: 'Terapi bekam 60 menit',
    },
  ],
  3: [
    {
      id: '3-2026-10-01',
      date: '01 Oktober 2026',
      treatment: 'Bekam',
      complaint: 'Badan pegal-pegal',
      handling: 'Terapi bekam 30 menit',
    },
  ],
  4: [
    {
      id: '4-2026-11-09',
      date: '09 November 2026',
      treatment: 'Akupuntur Tubuh',
      complaint: 'Nyeri di bagian pinggang',
      handling: 'Terapi akupuntur tubuh dengan 10 jarum',
      details: {
        fullName: 'Rudy Hartanto',
        age: '42',
        phone: '0825-3213-7809',
        address: 'Jl Kembang Asri No 3A',
        firstVisitDate: '06 November 2026',
        chiefComplaint: 'Nyeri Punggung Bawah',
        sinceWhen: '2 Minggu',
        painLevel: '7',
        complaintLocation: 'Punggung bawah',
        associatedComplaint: 'Kaku Pada Pagi Hari',
        medicalHistory: 'Tidak Ada',
        allergies: 'Tidak Ada',
        medications: 'Paracetamol, Obat Asam Lambung',
        previousTherapy: 'Fisioterapi',
        bloodPressure: '120/80',
        pulse: '72',
        temperature: '36.8',
        physicalExam: 'Dalam Batas Normal',
        pulseTongueExam: 'Tidak Ada',
        diagnosis: 'Qi Stagnation',
        therapies: ['Akupuntur Tubuh'],
        acupuncturePoints: 'LI14, ST36',
        needleCount: '10',
        therapyDuration: '30 menit',
        electroacupuncture: 'tidak',
        moxibustion: 'tidak',
        additionalTreatment: 'Terapi Herbal',
        responseAfterTherapy: 'Sangat Baik',
        complaintChanges: 'Nyeri Sedikit Berkurang',
        sideEffects: 'Tidak Ada',
        nextTherapyDate: '1 minggu lagi',
        patientEducation: 'Postur Tubuh Yang Benar',
      },
    },
    {
      id: '4-2026-10-10',
      date: '10 Oktober 2026',
      treatment: 'Bekam',
      complaint: 'Badan pegal-pegal',
      handling: 'Terapi bekam 60 menit',
    },
    {
      id: '4-2026-10-01',
      date: '01 Oktober 2026',
      treatment: 'Bekam',
      complaint: 'Badan pegal-pegal',
      handling: 'Terapi bekam 30 menit',
    },
  ],
};

const patientProfiles = {
  4: {
    address: 'Jl Kembang Asri No 3A',
    age: '42 Tahun',
  },
};

const monthIndexes = {
  januari: 0,
  februari: 1,
  maret: 2,
  april: 3,
  mei: 4,
  juni: 5,
  juli: 6,
  agustus: 7,
  september: 8,
  oktober: 9,
  november: 10,
  desember: 11,
};

const visitDateValue = (date) => {
  const [day, month, year] = date.toLowerCase().split(' ');
  return new Date(Number(year), monthIndexes[month], Number(day)).getTime();
};

function App() {
  const [activePath, setActivePath] = useState(window.location.pathname);
  const [patientsData, setPatientsData] = useState(patients);
  const [historyByPatient, setHistoryByPatient] = useState(visitHistory);
  const [profilesByPatient, setProfilesByPatient] = useState(patientProfiles);
  const [selectedPatient, setSelectedPatient] = useState(patients[3]);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('history');
  const [isHistoryPanelOpen, setIsHistoryPanelOpen] = useState(false);
  const [isCreatingRecord, setIsCreatingRecord] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [editingVisit, setEditingVisit] = useState(null);
  const [recordNotice, setRecordNotice] = useState('');

  useEffect(() => {
    const syncPath = () => setActivePath(window.location.pathname);
    window.addEventListener('popstate', syncPath);
    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  const openCustomerProfile = (patient) => {
    window.history.pushState(
      {},
      '',
      `/pelanggan?phone=${encodeURIComponent(patient.phone)}`,
    );
    setActivePath('/pelanggan');
  };

  const openCustomerDirectory = () => {
    window.history.pushState({}, '', '/pelanggan');
    setActivePath('/pelanggan');
  };

  const filteredPatients = patientsData.filter((patient) =>
    `${patient.name} ${patient.phone}`.toLowerCase().includes(search.toLowerCase()),
  );
  const patientHistory = [...(historyByPatient[selectedPatient.id] ?? [])]
    .sort((first, second) => visitDateValue(second.date) - visitDateValue(first.date));
  const patientProfile = profilesByPatient[selectedPatient.id] ?? {};
  const latestVisit = patientHistory[0]?.date ?? 'Belum ada kunjungan';
  const scrollToTopKey = isCreatingRecord
    ? 'record-form'
    : selectedVisit
      ? `record-detail-${selectedVisit.id}`
      : 'record-list';

  if (window.location.pathname === '/login') {
    return <LoginPage />;
  }

  if (window.location.pathname === '/register') {
    return <RegisterPage />;
  }

  if (window.location.pathname === '/booking') {
    return (
      <DashboardLayout className="booking-layout" scrollToTopKey="booking-page">
        <BookingPage />
      </DashboardLayout>
    );
  }

  if (window.location.pathname === '/pengingat-booking') {
    return (
      <DashboardLayout className="reminder-booking-layout" scrollToTopKey="booking-reminders">
        <BookingReminderPage />
      </DashboardLayout>
    );
  }

  if (window.location.pathname === '/dashboard') {
    return (
      <DashboardLayout className="dashboard-home-layout" scrollToTopKey="dashboard-page">
        <DashboardPage />
      </DashboardLayout>
    );
  }

  if (activePath === '/pelanggan') {
    return (
      <DashboardLayout className="customer-layout" scrollToTopKey="customer-data">
        <CustomerDataPage
          patients={patientsData}
          historyByPatient={historyByPatient}
          profilesByPatient={profilesByPatient}
        />
      </DashboardLayout>
    );
  }

  const saveRecord = (record) => {
    const updatedPatient = {
      ...selectedPatient,
      name: record.fullName.trim(),
      phone: record.phone.trim(),
    };
    const date = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
    const newVisit = {
      id: editingVisit?.id ?? `${selectedPatient.id}-${Date.now()}`,
      date: editingVisit?.date ?? date,
      treatment: record.therapies.join(', '),
      complaint: record.chiefComplaint.trim(),
      handling: record.additionalTreatment.trim()
        || record.acupuncturePoints.trim()
        || 'Penanganan tercatat',
      details: { ...record },
    };

    setPatientsData((current) =>
      current.map((patient) => (
        patient.id === selectedPatient.id ? updatedPatient : patient
      )),
    );
    setSelectedPatient(updatedPatient);
    setHistoryByPatient((current) => ({
      ...current,
      [selectedPatient.id]: editingVisit
        ? (current[selectedPatient.id] ?? []).map((visit) => (
          visit.id === editingVisit.id ? newVisit : visit
        ))
        : [newVisit, ...(current[selectedPatient.id] ?? [])],
    }));
    setProfilesByPatient((current) => ({
      ...current,
      [selectedPatient.id]: {
        ...current[selectedPatient.id],
        address: record.address.trim() || current[selectedPatient.id]?.address || '',
        age: record.age
          ? `${record.age} Tahun`
          : current[selectedPatient.id]?.age || '',
      },
    }));
    setIsCreatingRecord(false);
    if (editingVisit) {
      setSelectedVisit(newVisit);
    } else {
      setActiveTab('history');
      setIsHistoryPanelOpen(false);
    }
    setEditingVisit(null);
    setRecordNotice(`Rekam medis ${updatedPatient.name} berhasil disimpan.`);
  };

  if (window.location.pathname === '/chatbot-ai') {
    return (
      <DashboardLayout className="chatbot-layout" scrollToTopKey="chatbot-page">
        <ChatbotPage />
      </DashboardLayout>
    );
  }

  if (window.location.pathname === '/pengaturan') {
    return (
      <DashboardLayout className="settings-layout" scrollToTopKey="settings-page">
        <SettingsPage />
      </DashboardLayout>
    );
  }

  if (window.location.pathname === '/potensi-pelanggan') {
    return (
      <DashboardLayout className="potential-layout" scrollToTopKey="potential-dashboard">
        <PotentialCustomersPage />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout className="record-layout" scrollToTopKey={scrollToTopKey}>
      <div className="page-header">
        <div>
          <h1>Rekam Medis</h1>
          <p>Catatan keluhan dan penanganan pasien</p>
        </div>
        <div className="page-header-actions">
          <button type="button" className="header-icon" aria-label="Notifikasi">
            <Bell size={19} />
          </button>
          <button type="button" className="header-icon" aria-label="Profil">
            <CircleUserRound size={32} />
          </button>
        </div>
      </div>

      {isCreatingRecord ? (
        <MedicalRecordForm
          initialData={editingVisit?.details}
          onCancel={() => {
            setIsCreatingRecord(false);
            setEditingVisit(null);
          }}
          onSave={saveRecord}
        />
      ) : selectedVisit ? (
        <MedicalRecordDetail
          patient={selectedPatient}
          visit={selectedVisit}
          onBack={() => setSelectedVisit(null)}
          onEdit={() => {
            setEditingVisit({
              ...selectedVisit,
              details: selectedVisit.details ?? {
                fullName: selectedPatient.name,
                phone: selectedPatient.phone,
                address: patientProfile.address ?? '',
                age: patientProfile.age?.replace(' Tahun', '') ?? '',
                chiefComplaint: selectedVisit.complaint,
                therapies: [selectedVisit.treatment],
              },
            });
            setIsCreatingRecord(true);
          }}
        />
      ) : (
        <>
          {recordNotice && (
            <p className="record-notice" role="status">{recordNotice}</p>
          )}
          <section
            className={`record-content${isHistoryPanelOpen ? ' with-history-panel' : ''}`}
            aria-label="Data rekam medis"
          >
            <button
              type="button"
              className="add-record-button"
              onClick={() => {
                setRecordNotice('');
                setSelectedVisit(null);
                setEditingVisit(null);
                setIsHistoryPanelOpen(false);
                setIsCreatingRecord(true);
              }}
            >
              <Plus size={18} />
              Catat Rekam Medis
            </button>

            <div className={`record-panels${isHistoryPanelOpen ? ' with-history-panel' : ''}`}>
          <section className="patient-list-panel" aria-label="Daftar pasien">
            <label className="patient-search">
              <Search size={16} />
              <input
                type="search"
                placeholder="Cari Nama Pelanggan disini..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <div className="patient-list-heading">
              <h2>Data Pelanggan</h2>
              <button
                type="button"
                className="patient-list-heading-link"
                aria-label="Buka halaman Data Pelanggan"
                title="Buka halaman Data Pelanggan"
                onClick={openCustomerDirectory}
              >
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            </div>

            <div className="patient-list">
              {filteredPatients.map((patient) => {
                const isSelected = patient.id === selectedPatient.id;

                return (
                  <div
                    className={`patient-item${isSelected ? ' selected' : ''}`}
                    key={patient.id}
                  >
                    <button
                      type="button"
                      className="patient-profile-link"
                      aria-label={`Buka data pelanggan ${patient.name}`}
                      title={`Buka data pelanggan ${patient.name}`}
                      onClick={() => openCustomerProfile(patient)}
                    >
                      <CircleUserRound className="patient-avatar" size={47} />
                    </button>
                    <button
                      type="button"
                      className="patient-select"
                      onClick={() => {
                        setSelectedPatient(patient);
                        setSelectedVisit(null);
                        setActiveTab('history');
                        setIsHistoryPanelOpen(false);
                      }}
                      aria-pressed={isSelected}
                    >
                      <span className="patient-summary">
                        <span className="patient-name">{patient.name}</span>
                        <span className="patient-phone">{patient.phone}</span>
                      </span>
                    </button>
                  </div>
                );
              })}
              {filteredPatients.length === 0 && (
                <p className="empty-patients">Pasien tidak ditemukan.</p>
              )}
            </div>
          </section>

          <section className="patient-detail-panel" aria-label="Detail pasien">
            <div className="patient-detail-header">
              <div className="patient-identity">
                <CircleUserRound className="detail-avatar" size={50} />
                <div>
                  <h2>{selectedPatient.name}</h2>
                  <p>{selectedPatient.phone}</p>
                </div>
              </div>
              <button
                type="button"
                className="history-button"
                onClick={() => setIsHistoryPanelOpen(true)}
                aria-expanded={isHistoryPanelOpen}
                aria-controls="visit-history-panel"
              >
                Lihat Riwayat
              </button>
              <div className="detail-tabs" role="tablist" aria-label="Informasi pasien">
                <button
                  type="button"
                  className={activeTab === 'history' ? 'active' : ''}
                  onClick={() => setActiveTab('history')}
                  role="tab"
                  aria-selected={activeTab === 'history'}
                >
                  Riwayat Kunjungan
                </button>
                <button
                  type="button"
                  className={activeTab === 'profile' ? 'active' : ''}
                  onClick={() => setActiveTab('profile')}
                  role="tab"
                  aria-selected={activeTab === 'profile'}
                >
                  Detail Profil
                </button>
              </div>
            </div>

            <div className="patient-detail-body">
              {activeTab === 'history' ? (
                <div className="history-timeline">
                  {patientHistory.map((visit) => (
                    <article className="history-entry" key={visit.id}>
                      <span className="timeline-dot" aria-hidden="true" />
                      <h3>{visit.date}</h3>
                      <div className="visit-description">
                        <h4>{visit.treatment}</h4>
                        <p><strong>Keluhan:</strong> {visit.complaint}</p>
                        <p><strong>Penanganan:</strong> {visit.handling}</p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="profile-details" role="tabpanel">
                  <div className="profile-info">
                    <h3>Informasi Pelanggan</h3>
                    <dl>
                      <div className="profile-row">
                        <dt>Nama Lengkap</dt>
                        <span aria-hidden="true">:</span>
                        <dd>{selectedPatient.name}</dd>
                      </div>
                      <div className="profile-row">
                        <dt>Alamat</dt>
                        <span aria-hidden="true">:</span>
                        <dd>{patientProfile.address ?? '—'}</dd>
                      </div>
                      <div className="profile-row">
                        <dt>Usia</dt>
                        <span aria-hidden="true">:</span>
                        <dd>{patientProfile.age ?? '—'}</dd>
                      </div>
                      <div className="profile-row">
                        <dt>Kontak</dt>
                        <span aria-hidden="true">:</span>
                        <dd>{selectedPatient.phone}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="profile-stats">
                    <div className="profile-stat-card">
                      <CalendarDays size={16} aria-hidden="true" />
                      <div>
                        <span>Total Kunjungan</span>
                        <strong>{patientHistory.length} Kali</strong>
                      </div>
                    </div>
                    <div className="profile-stat-card latest-visit">
                      <div>
                        <span>Terakhir Berkunjung</span>
                        <strong>{latestVisit}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {isHistoryPanelOpen && (
            <aside
              className="history-side-panel"
              id="visit-history-panel"
              aria-label={`Riwayat rekam medis ${selectedPatient.name}`}
            >
              <div className="history-side-header">
                <h2>Riwayat Rekam Medis</h2>
                <button
                  type="button"
                  className="close-history-panel"
                  onClick={() => setIsHistoryPanelOpen(false)}
                  aria-label="Tutup riwayat"
                >
                  <X size={17} />
                </button>
              </div>

              <div className="history-side-list">
                {patientHistory.map((visit) => (
                  <button
                    type="button"
                    className="history-visit-card"
                    key={visit.id}
                    onClick={(event) => {
                      event.currentTarget.blur();
                      setSelectedVisit(visit);
                      setIsHistoryPanelOpen(false);
                    }}
                  >
                    <FileText className="history-visit-icon" size={27} />
                    <span className="history-visit-copy">
                      <strong>{visit.date}</strong>
                      <span>{visit.treatment}</span>
                    </span>
                    <ChevronRight size={17} />
                  </button>
                ))}
                {patientHistory.length === 0 && (
                  <p className="empty-history">Belum ada riwayat kunjungan.</p>
                )}
              </div>
            </aside>
          )}
            </div>
          </section>
        </>
      )}
    </DashboardLayout>
  );
}

export default App;
