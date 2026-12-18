import { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  CircleUserRound,
  FileText,
  MoreVertical,
  Pencil,
  Plus,
  Save,
  Search,
  X,
} from 'lucide-react';
import MedicalRecordDetail from './MedicalRecordDetail';
import '../styles/CustomerDataPage.css';

const services = [
  'Akupuntur Wajah',
  'Akupuntur Slimming',
  'Akupuntur Tubuh',
  'Bekam',
  'Massage Full Body + Totok Wajah',
  'Totok Wajah',
  'Massage Full Body',
];

const initialCustomers = [
  {
    id: 'C-001',
    name: 'Dewi Lestari',
    address: 'Jl. Sumber Asri No 06, Surabaya, Jawa Timur',
    contact: '0812-3456-7890',
    age: '34',
    service: 'Akupuntur Tubuh',
    bookingDate: '2026-11-06',
    bookingTime: '08:00',
  },
  {
    id: 'C-002',
    name: 'Budi Susanto',
    address: 'Jl. Arjuna Block C',
    contact: '0813-9820-7112',
    age: '55',
    service: 'Bekam',
    bookingDate: '2026-11-08',
    bookingTime: '09:30',
  },
  {
    id: 'C-003',
    name: 'Novita',
    address: 'Jl. Dukuh Kupang Barat 3C No 2',
    contact: '0823-1233-4577',
    age: '25',
    service: 'Akupuntur Slimming',
    bookingDate: '2026-11-08',
    bookingTime: '08:00',
  },
  {
    id: 'C-004',
    name: 'Rudy Hartanto',
    address: 'Jl. Kembang Asri No 3A',
    contact: '0825-3213-7809',
    age: '42',
    service: 'Akupuntur Tubuh',
    bookingDate: '2026-11-09',
    bookingTime: '08:00',
  },
  {
    id: 'C-005',
    name: 'Nadia Safira',
    address: 'Jl. Dukuh Kupang No 6',
    contact: '0825-1123-6678',
    age: '20',
    service: 'Massage Full Body + Totok Wajah',
    bookingDate: '2026-11-09',
    bookingTime: '10:00',
  },
  ...[
    'Ayu Permata',
    'Fajar Ramadhan',
    'Siti Aminah',
    'Rizky Pratama',
    'Maya Putri',
    'Andi Saputra',
    'Lina Marlina',
    'Dimas Prakoso',
    'Rina Puspita',
    'Tono Wijaya',
    'Intan Permata',
    'Agus Setiawan',
    'Wulan Sari',
    'Doni Kurniawan',
    'Putri Maharani',
  ].map((name, index) => ({
    id: `C-${String(index + 6).padStart(3, '0')}`,
    name,
    address: `Jl. Melati Indah No ${index + 10}`,
    contact: `0812-0000-${String(index + 11).padStart(4, '0')}`,
    age: String(22 + ((index * 3) % 35)),
    service: services[index % services.length],
    bookingDate: `2026-11-${String(10 + (index % 10)).padStart(2, '0')}`,
    bookingTime: ['10:00', '11:00', '13:30'][index % 3],
  })),
];

const monthNames = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const formatBookingDate = (date) => {
  const [year, month, day] = date.split('-');
  return `${day} ${monthNames[Number(month) - 1]} ${year}`;
};

const formatBookingTime = (time) => time.replace(':', '.');

function PageHeader() {
  return (
    <header className="page-header customer-page-header">
      <div>
        <h1>Data Pelanggan</h1>
        <p>Kelola profil pelanggan dan riwayat kunjungan</p>
      </div>
      <div className="page-header-actions">
        <button type="button" className="header-icon" aria-label="Notifikasi">
          <Bell size={19} />
        </button>
        <button type="button" className="header-icon" aria-label="Profil">
          <CircleUserRound size={32} />
        </button>
      </div>
    </header>
  );
}

function CustomerTable({
  customers,
  totalCount,
  page,
  onPageChange,
  onEdit,
  onDetail,
  onDelete,
  activeMenuId,
  onToggleMenu,
}) {
  const pageCount = Math.max(1, Math.ceil(totalCount / 5));
  const firstPageNumber = Math.floor((page - 1) / 2) * 2 + 1;
  const visiblePages = totalCount === 0
    ? [1]
    : [...new Set([firstPageNumber, Math.min(firstPageNumber + 1, pageCount)])];

  return (
    <div className="customer-table-frame">
      <table className="customer-table">
        <thead>
          <tr>
            <th scope="col">Nama</th>
            <th scope="col">Alamat</th>
            <th scope="col">Kontak</th>
            <th scope="col">Usia</th>
            <th scope="col">Jenis Layanan</th>
            <th scope="col">Tanggal Booking</th>
            <th scope="col">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => (
            <tr key={customer.id}>
              <td>{customer.name}</td>
              <td>{customer.address}</td>
              <td>{customer.contact}</td>
              <td>{customer.age} tahun</td>
              <td>{customer.service}</td>
              <td>
                <span>{formatBookingDate(customer.bookingDate)}</span>
                <small>{formatBookingTime(customer.bookingTime)}</small>
              </td>
              <td>
                <div className="customer-row-actions">
                  <button
                    type="button"
                    className="customer-more-button"
                    onClick={() => onToggleMenu(customer.id)}
                    aria-label={`Aksi ${customer.name}`}
                    aria-expanded={activeMenuId === customer.id}
                  >
                    <MoreVertical size={17} />
                  </button>
                  {activeMenuId === customer.id && (
                    <div className="customer-action-menu" role="menu">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => onEdit(customer)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => onDetail(customer)}
                      >
                        Detail
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => onDelete(customer)}
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </div>
              </td>
            </tr>
          ))}
          {customers.length === 0 && (
            <tr>
              <td className="customer-empty-row" colSpan="7">
                Data pelanggan tidak ditemukan.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <div className="customer-pagination">
        <span>
          Menampilkan {totalCount === 0 ? 0 : (page - 1) * 5 + 1}-{Math.min(page * 5, totalCount)} dari {totalCount} pelanggan
        </span>
        <div>
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page === 1}
            aria-label="Halaman sebelumnya"
          >
            ←
          </button>
          {visiblePages.map((pageNumber) => (
            <button
              type="button"
              key={pageNumber}
              onClick={() => onPageChange(pageNumber)}
              className={page === pageNumber ? 'active' : ''}
              aria-label={`Halaman ${pageNumber}`}
            >
              {pageNumber}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onPageChange(Math.min(page + 1, pageCount))}
            disabled={page === pageCount}
            aria-label="Halaman berikutnya"
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}

function CustomerForm({ customer, onCancel, onSave }) {
  const [draft, setDraft] = useState(() => ({
    name: customer?.name ?? '',
    address: customer?.address ?? '',
    contact: customer?.contact ?? '',
    age: customer?.age ?? '',
    service: customer?.service ?? '',
    bookingDate: customer?.bookingDate ?? '',
    bookingTime: customer?.bookingTime ?? '',
  }));
  const isEditing = Boolean(customer);

  const updateDraft = (event) => {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: value }));
  };

  return (
    <main className="customer-form-content">
      <div className="customer-form-heading">
        <button
          type="button"
          className="customer-back-button"
          onClick={onCancel}
          aria-label="Kembali ke data pelanggan"
        >
          <ArrowLeft size={20} />
        </button>
        <h2>{isEditing ? 'Edit Data Pelanggan' : 'Tambah Data Pelanggan'}</h2>
      </div>

      <form
        className="customer-form-card"
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            ...customer,
            ...draft,
            name: draft.name.trim(),
            address: draft.address.trim(),
            contact: draft.contact.trim(),
          });
        }}
      >
        <section className="customer-form-panel">
          <h3>Data Pelanggan</h3>
          <div className="customer-form-grid">
            <div className="customer-form-column">
              <label>
                <span>Nama Lengkap</span>
                <input
                  name="name"
                  value={draft.name}
                  onChange={updateDraft}
                  placeholder="Isi alamat anda disini....."
                  autoComplete="name"
                  required
                />
              </label>
              <label>
                <span>Alamat</span>
                <textarea
                  name="address"
                  value={draft.address}
                  onChange={updateDraft}
                  placeholder="Tuliskan alamat lengkap disini........."
                  required
                />
              </label>
              <label>
                <span>Kontak</span>
                <input
                  name="contact"
                  type="tel"
                  value={draft.contact}
                  onChange={updateDraft}
                  placeholder="Isi kontak disini........."
                  autoComplete="tel"
                  required
                />
              </label>
            </div>

            <div className="customer-form-column">
              <label>
                <span>Usia</span>
                <input
                  name="age"
                  type="number"
                  min="1"
                  max="120"
                  value={draft.age}
                  onChange={updateDraft}
                  placeholder="Isi usia disini..................."
                  required
                />
              </label>
              <fieldset className="customer-service-fieldset">
                <legend>Jenis Layanan</legend>
                <div className="customer-service-options">
                  {services.map((service) => (
                    <label key={service}>
                      <input
                        type="radio"
                        name="service"
                        value={service}
                        checked={draft.service === service}
                        onChange={updateDraft}
                        required
                      />
                      <span>{service}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label>
                <span>Tanggal Booking</span>
                <input
                  name="bookingDate"
                  type="date"
                  value={draft.bookingDate}
                  onChange={updateDraft}
                  required
                />
              </label>
              <label>
                <span>Jam Booking</span>
                <input
                  name="bookingTime"
                  type="time"
                  value={draft.bookingTime}
                  onChange={updateDraft}
                  required
                />
              </label>
            </div>
          </div>
        </section>
        <div className="customer-form-actions">
          <button type="button" onClick={onCancel}>Batal</button>
          <button type="submit">
            {isEditing ? 'Simpan Perubahan' : 'Simpan Data Pelanggan'}
            <Save size={13} aria-hidden="true" />
          </button>
        </div>
      </form>
    </main>
  );
}

function CustomerDetailPanel({ customer, visits = [], onClose, onSave, onOpenVisit }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(() => ({ ...customer }));
  const updateDraft = (event) => {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: value }));
  };

  return (
    <>
      <button
        type="button"
        className="customer-detail-backdrop"
        onClick={onClose}
        aria-label="Tutup detail pelanggan"
      />
      <aside className="customer-detail-panel" aria-label={`Data pelanggan ${customer.name}`}>
        <div className="customer-detail-panel-heading">
          <h2>Data Pelanggan</h2>
          <button type="button" onClick={onClose} aria-label="Tutup detail">
            <X size={17} />
          </button>
        </div>
        <form
          className="customer-detail-panel-form"
          onSubmit={(event) => {
            event.preventDefault();
            onSave({ ...customer, ...draft });
            setIsEditing(false);
          }}
        >
          <section className="customer-form-panel">
            <div className="customer-detail-form-grid">
              <div className="customer-form-column">
                <label>
                  <span>Nama Lengkap</span>
                  <input
                    name="name"
                    value={draft.name}
                    onChange={updateDraft}
                    readOnly={!isEditing}
                  />
                </label>
                <label>
                  <span>Alamat</span>
                  <textarea
                    name="address"
                    value={draft.address}
                    onChange={updateDraft}
                    readOnly={!isEditing}
                  />
                </label>
                <label>
                  <span>Kontak</span>
                  <input
                    name="contact"
                    value={draft.contact}
                    onChange={updateDraft}
                    readOnly={!isEditing}
                  />
                </label>
              </div>
              <div className="customer-form-column">
                <label>
                  <span>Usia</span>
                  <input
                    name="age"
                    type={isEditing ? 'number' : 'text'}
                    min="1"
                    max="120"
                    value={isEditing ? draft.age : `${draft.age} Tahun`}
                    onChange={updateDraft}
                    readOnly={!isEditing}
                  />
                </label>
                <fieldset className="customer-service-fieldset">
                  <legend>Jenis Layanan</legend>
                  <div className="customer-service-options">
                    {services.map((service) => (
                      <label key={service}>
                        <input
                          type="radio"
                          name="service"
                          value={service}
                          checked={draft.service === service}
                          onChange={updateDraft}
                          disabled={!isEditing}
                        />
                        <span>{service}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label>
                  <span>Tanggal Booking</span>
                  <input
                    name="bookingDate"
                    type={isEditing ? 'date' : 'text'}
                    value={isEditing ? draft.bookingDate : formatBookingDate(draft.bookingDate)}
                    onChange={updateDraft}
                    readOnly={!isEditing}
                  />
                </label>
                <label>
                  <span>Jam Booking</span>
                  <input
                    name="bookingTime"
                    type={isEditing ? 'time' : 'text'}
                    value={isEditing ? draft.bookingTime : formatBookingTime(draft.bookingTime)}
                    onChange={updateDraft}
                    readOnly={!isEditing}
                  />
                </label>
              </div>
            </div>
          </section>
          <div className="customer-detail-panel-actions">
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              aria-pressed={isEditing}
            >
              <Pencil size={13} />
              Edit
            </button>
            <button type="submit">
              <Save size={13} />
              Simpan
            </button>
          </div>
          <section className="customer-medical-history" aria-labelledby="customer-medical-history-title">
            <h3 id="customer-medical-history-title">Riwayat Rekam Medis</h3>
            <div className="customer-medical-history-list">
              {visits.map((visit) => (
                <button
                  type="button"
                  className="customer-medical-history-item"
                  key={visit.id}
                  onClick={() => onOpenVisit(visit)}
                >
                  <FileText size={17} aria-hidden="true" />
                  <span>
                    <strong>{visit.date}</strong>
                    <span>{visit.treatment}</span>
                    <small>{visit.complaint || 'Tidak ada keluhan'}</small>
                  </span>
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              ))}
              {visits.length === 0 && (
                <p className="customer-medical-history-empty">Belum ada riwayat rekam medis.</p>
              )}
            </div>
          </section>
        </form>
      </aside>
    </>
  );
}

function CustomerDataPage({
  patients = [],
  historyByPatient = {},
  profilesByPatient = {},
}) {
  const customerRows = initialCustomers.map((customer) => {
    const linkedPatientId = Number(customer.id.replace('C-', ''));
    const patient = patients.find((item) => item.phone === customer.contact)
      ?? patients.find((item) => item.id === linkedPatientId);
    if (!patient) {
      return customer;
    }

    const profile = profilesByPatient[patient.id] ?? {};
    return {
      ...customer,
      name: patient.name,
      contact: patient.phone,
      address: profile.address || customer.address,
      age: profile.age?.replace(' Tahun', '') || customer.age,
    };
  });
  const requestedPhone = new URLSearchParams(window.location.search).get('phone');
  const requestedCustomer = customerRows.find(
    (customer) => customer.contact === requestedPhone,
  );
  const [customers, setCustomers] = useState(customerRows);
  const [view, setView] = useState(requestedCustomer ? 'detail' : 'list');
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState(requestedCustomer?.id ?? null);
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);

  const filteredCustomers = customers.filter((customer) => (
    `${customer.name} ${customer.address} ${customer.contact}`
      .toLocaleLowerCase('id-ID')
      .includes(search.toLocaleLowerCase('id-ID'))
    && (!serviceFilter || customer.service === serviceFilter)
    && (!dateFilter || customer.bookingDate === dateFilter)
  ));
  const pageCount = Math.max(1, Math.ceil(filteredCustomers.length / 5));
  const currentPage = Math.min(page, pageCount);
  const pageCustomers = filteredCustomers.slice((currentPage - 1) * 5, currentPage * 5);
  const editingCustomer = customers.find((customer) => customer.id === editingCustomerId);
  const selectedCustomer = customers.find((customer) => customer.id === selectedCustomerId);
  const linkedPatient = patients.find((patient) => patient.phone === selectedCustomer?.contact);
  const selectedPatientVisits = linkedPatient
    ? historyByPatient[linkedPatient.id] ?? []
    : [];
  const uniqueDates = [...new Set(customers.map((customer) => customer.bookingDate))].sort();

  const startAddCustomer = () => {
    setEditingCustomerId(null);
    setView('add');
  };

  const startEditCustomer = (customer) => {
    setEditingCustomerId(customer.id);
    setSelectedCustomerId(customer.id);
    setSelectedVisit(null);
    setActiveMenuId(null);
    setView('edit');
  };

  const startDetailCustomer = (customer) => {
    setSelectedCustomerId(customer.id);
    setSelectedVisit(null);
    setActiveMenuId(null);
    setView('detail');
  };

  const saveCustomer = (customerData) => {
    if (editingCustomerId) {
      setCustomers((current) => current.map((customer) => (
        customer.id === editingCustomerId
          ? { ...customer, ...customerData, id: editingCustomerId }
          : customer
      )));
    } else {
      const newCustomer = {
        ...customerData,
        id: `C-${Date.now()}`,
      };
      setCustomers((current) => [newCustomer, ...current]);
      setPage(1);
    }

    setSearch('');
    setServiceFilter('');
    setDateFilter('');
    setActiveMenuId(null);
    setView('list');
    setEditingCustomerId(null);
  };

  const saveDetailCustomer = (updatedCustomer) => {
    setCustomers((current) => current.map((customer) => (
      customer.id === updatedCustomer.id ? updatedCustomer : customer
    )));
  };

  const deleteCustomer = (customer) => {
    const confirmed = window.confirm(`Hapus data pelanggan ${customer.name}?`);
    setActiveMenuId(null);

    if (confirmed) {
      setCustomers((current) => current.filter((item) => item.id !== customer.id));
      if (selectedCustomerId === customer.id) {
        setSelectedCustomerId(null);
        setView('list');
      }
    }
  };

  return (
    <div className="customer-data-screen">
      <PageHeader />

      {selectedVisit && linkedPatient ? (
        <MedicalRecordDetail
          patient={linkedPatient}
          visit={selectedVisit}
          onBack={() => setSelectedVisit(null)}
        />
      ) : (
        <>
          {(view === 'add' || view === 'edit') && (
            <CustomerForm
              key={view === 'edit' ? editingCustomerId : 'new-customer'}
              customer={view === 'edit' ? editingCustomer : null}
              onCancel={() => {
                setView('list');
                setEditingCustomerId(null);
              }}
              onSave={saveCustomer}
            />
          )}

          {(view === 'list' || view === 'detail') && (
            <main className={`customer-list-content${view === 'detail' ? ' with-detail' : ''}`}>
          <button
            type="button"
            className="customer-add-button"
            onClick={startAddCustomer}
          >
            <Plus size={18} />
            Tambah Pelanggan
          </button>

          <section className="customer-list-card" aria-label="Daftar data pelanggan">
            <div className="customer-filter-bar">
              <label className="customer-search-field">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari Nama Pelanggan disini...."
                  aria-label="Cari pelanggan"
                />
              </label>
              <select
                value={serviceFilter}
                onChange={(event) => {
                  setServiceFilter(event.target.value);
                  setPage(1);
                }}
                aria-label="Filter jenis layanan"
              >
                <option value="">Jenis Layanan</option>
                {services.map((service) => (
                  <option key={service} value={service}>{service}</option>
                ))}
              </select>
              <select
                value={dateFilter}
                onChange={(event) => {
                  setDateFilter(event.target.value);
                  setPage(1);
                }}
                aria-label="Filter tanggal booking"
              >
                <option value="">Tanggal Booking</option>
                {uniqueDates.map((date) => (
                  <option key={date} value={date}>{formatBookingDate(date)}</option>
                ))}
              </select>
            </div>

            <CustomerTable
              customers={pageCustomers}
              totalCount={filteredCustomers.length}
              page={currentPage}
              onPageChange={setPage}
              onEdit={startEditCustomer}
              onDetail={startDetailCustomer}
              onDelete={deleteCustomer}
              activeMenuId={activeMenuId}
              onToggleMenu={(id) => setActiveMenuId((current) => current === id ? null : id)}
            />
          </section>

          {view === 'detail' && selectedCustomer && (
            <CustomerDetailPanel
              key={selectedCustomer.id}
              customer={selectedCustomer}
              visits={selectedPatientVisits}
              onClose={() => {
                setSelectedCustomerId(null);
                setView('list');
              }}
              onSave={saveDetailCustomer}
              onOpenVisit={setSelectedVisit}
            />
          )}
            </main>
          )}
        </>
      )}
    </div>
  );
}

export default CustomerDataPage;
