import { useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CircleUserRound,
  FileText,
  MoreVertical,
} from 'lucide-react';
import '../styles/PotentialCustomersPage.css';

const firstTenCustomers = [
  {
    id: 'P-001',
    name: 'Dewi Lestari',
    score: 92,
    reason: 'Riwayat kunjungan rutin',
    lastVisit: '23 November 2026',
    visits: 12,
    phone: '0812-3456-7890',
    email: 'dewi.lestari@email.com',
    recommendation: 'Hubungi pelanggan untuk menjadwalkan kunjungan berikutnya.',
    followUp: '05 Desember 2026',
  },
  {
    id: 'P-002',
    name: 'Budi Susanto',
    score: 86,
    reason: 'Riwayat kunjungan rutin',
    lastVisit: '18 November 2026',
    visits: 9,
    phone: '0813-9820-7112',
    email: 'budi.susanto@email.com',
    recommendation: 'Kirim pengingat booking dan tawarkan jadwal yang tersedia.',
    followUp: '04 Desember 2026',
  },
  {
    id: 'P-003',
    name: 'Novita',
    score: 65,
    reason: 'Riwayat kunjungan jarang berkunjung',
    lastVisit: '02 Oktober 2026',
    visits: 4,
    phone: '0823-1233-4577',
    email: 'novita@email.com',
    recommendation: 'Tanyakan kebutuhan terapi dan tawarkan konsultasi lanjutan.',
    followUp: '10 Desember 2026',
  },
  {
    id: 'P-004',
    name: 'Rudy Hartanto',
    score: 15,
    reason: 'Riwayat kunjungan tidak berpotensi kembali',
    lastVisit: '09 November 2026',
    visits: 2,
    phone: '0825-3213-7809',
    email: 'rudy.hartanto@email.com',
    recommendation: 'Tinjau kembali hasil kunjungan sebelum mengirim pengingat.',
    followUp: 'Belum dijadwalkan',
  },
  {
    id: 'P-005',
    name: 'Nadia Safira',
    score: 20,
    reason: 'Riwayat kunjungan tidak berpotensi kembali',
    lastVisit: '15 September 2026',
    visits: 1,
    phone: '0812-8877-6655',
    email: 'nadia.safira@email.com',
    recommendation: 'Lakukan tindak lanjut secara personal.',
    followUp: 'Belum dijadwalkan',
  },
  {
    id: 'P-006',
    name: 'Ayu Permata',
    score: 78,
    reason: 'Booking belum memiliki jadwal lanjutan',
    lastVisit: '27 Oktober 2026',
    visits: 6,
    phone: '0812-4567-8910',
    email: 'ayu.permata@email.com',
    recommendation: 'Tawarkan jadwal kunjungan rutin.',
    followUp: '08 Desember 2026',
  },
  {
    id: 'P-007',
    name: 'Fajar Ramadhan',
    score: 72,
    reason: 'Kunjungan terakhir lebih dari 30 hari',
    lastVisit: '20 September 2026',
    visits: 5,
    phone: '0813-4567-8910',
    email: 'fajar.ramadhan@email.com',
    recommendation: 'Kirim pesan pengingat kunjungan.',
    followUp: '12 Desember 2026',
  },
  {
    id: 'P-008',
    name: 'Siti Aminah',
    score: 60,
    reason: 'Belum melakukan booking lanjutan',
    lastVisit: '12 Oktober 2026',
    visits: 3,
    phone: '0812-5678-9012',
    email: 'siti.aminah@email.com',
    recommendation: 'Hubungi untuk mengetahui jadwal yang sesuai.',
    followUp: '14 Desember 2026',
  },
  {
    id: 'P-009',
    name: 'Rizky Pratama',
    score: 45,
    reason: 'Frekuensi kunjungan mulai menurun',
    lastVisit: '08 Oktober 2026',
    visits: 3,
    phone: '0813-5678-9012',
    email: 'rizky.pratama@email.com',
    recommendation: 'Tawarkan konsultasi singkat sebelum booking berikutnya.',
    followUp: '16 Desember 2026',
  },
  {
    id: 'P-010',
    name: 'Maya Putri',
    score: 35,
    reason: 'Belum melakukan booking lanjutan',
    lastVisit: '19 September 2026',
    visits: 2,
    phone: '0812-6789-0123',
    email: 'maya.putri@email.com',
    recommendation: 'Kirim informasi layanan yang sesuai dengan kunjungan terakhir.',
    followUp: '18 Desember 2026',
  },
];

const additionalCustomers = [
  { id: 'P-011', name: 'Andi Saputra', score: 83, reason: 'Riwayat kunjungan rutin' },
  { id: 'P-012', name: 'Lina Marlina', score: 76, reason: 'Belum melakukan booking lanjutan' },
  { id: 'P-013', name: 'Dimas Prakoso', score: 68, reason: 'Kunjungan terakhir lebih dari 30 hari' },
  { id: 'P-014', name: 'Rina Puspita', score: 58, reason: 'Frekuensi kunjungan mulai menurun' },
  { id: 'P-015', name: 'Tono Wijaya', score: 48, reason: 'Belum melakukan booking lanjutan' },
  { id: 'P-016', name: 'Intan Permata', score: 40, reason: 'Riwayat kunjungan jarang berkunjung' },
  { id: 'P-017', name: 'Agus Setiawan', score: 32, reason: 'Kunjungan terakhir lebih dari 30 hari' },
  { id: 'P-018', name: 'Wulan Sari', score: 28, reason: 'Frekuensi kunjungan mulai menurun' },
  { id: 'P-019', name: 'Doni Kurniawan', score: 18, reason: 'Riwayat kunjungan tidak berpotensi kembali' },
  { id: 'P-020', name: 'Putri Maharani', score: 12, reason: 'Riwayat kunjungan tidak berpotensi kembali' },
].map((customer, index) => ({
  ...customer,
  lastVisit: '30 Oktober 2026',
  visits: index + 1,
  phone: `0812-0000-${String(index + 11).padStart(4, '0')}`,
  email: `${customer.name.toLowerCase().replace(/\s+/g, '.')}@email.com`,
  recommendation: customer.score >= 50
    ? 'Hubungi pelanggan untuk menjadwalkan kunjungan berikutnya.'
    : 'Tinjau kembali hasil kunjungan sebelum mengirim pengingat.',
  followUp: 'Belum dijadwalkan',
}));

const initialCustomers = [...firstTenCustomers, ...additionalCustomers];
const formatScore = (score) => `${score}%`;

function PageHeader() {
  return (
    <header className="page-header">
      <div>
        <h1>Potensi Pelanggan</h1>
        <p>Prediksi kunjungan ulang pelanggan</p>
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

function PotentialTable({
  customers,
  page,
  totalCount,
  onPageChange,
  onOpenDetail,
  onOpenEdit,
  onDelete,
  activeMenuId,
  onToggleMenu,
  showPagination,
}) {
  const pageCount = Math.ceil(totalCount / 5);
  const firstPageNumber = Math.floor((page - 1) / 2) * 2 + 1;
  const visiblePages = [firstPageNumber, Math.min(firstPageNumber + 1, pageCount)];

  return (
    <div className="potential-table-frame">
      <div className="potential-table-inner">
        <div className="potential-table-scroll">
          <table className="potential-table">
            <thead>
              <tr>
                <th scope="col">Nama</th>
                <th scope="col">Skor Potensi</th>
                <th scope="col">Alasan</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td>{customer.name}</td>
                  <td><span className="potential-score">{formatScore(customer.score)}</span></td>
                  <td>{customer.reason}</td>
                  <td>
                    <div className="potential-row-actions">
                      <button
                        type="button"
                        className="potential-more-button"
                        onClick={() => onToggleMenu(customer.id)}
                        aria-label={`Aksi ${customer.name}`}
                        aria-expanded={activeMenuId === customer.id}
                      >
                        <MoreVertical size={17} />
                      </button>
                      {activeMenuId === customer.id && (
                        <div className="potential-action-menu" role="menu">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => onOpenDetail(customer)}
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
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => onOpenEdit(customer)}
                          >
                            Edit
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {showPagination && (
          <div className="potential-pagination">
            <span>
              Menampilkan {(page - 1) * 5 + 1}-{Math.min(page * 5, totalCount)} dari {totalCount} pelanggan
            </span>
            <div>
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
        )}
      </div>
    </div>
  );
}

function DetailRows({ title, rows }) {
  return (
    <section className="potential-detail-section">
      <h3>{title}</h3>
      <dl>
        {rows.map(([label, value]) => (
          <div className="potential-detail-row" key={label}>
            <dt>{label}</dt>
            <span aria-hidden="true">:</span>
            <dd>{value || '—'}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function PotentialCustomerDetail({ customer, referenceDate, onBack, onEdit }) {
  const isPotential = customer.score >= 50;

  return (
    <section className="potential-detail-page" aria-label="Detail potensi pelanggan">
      <div className="potential-detail-heading">
        <div>
          <button
            type="button"
            className="potential-back-button"
            onClick={onBack}
            aria-label="Kembali ke daftar potensi pelanggan"
          >
            <ArrowLeft size={20} />
          </button>
          <h2>Detail Potensi Pelanggan</h2>
        </div>
        <div className="potential-detail-actions">
          <button type="button" onClick={onEdit}>Edit</button>
          <button type="button" onClick={() => window.print()}>Cetak</button>
        </div>
      </div>

      <article className="potential-detail-document">
        <header className="potential-document-header">
          <div>
            <FileText size={38} aria-hidden="true" />
            <span>
              <strong>Potensi Pelanggan</strong>
              <small>Analisis kunjungan ulang pelanggan</small>
            </span>
          </div>
          <strong>ID PELANGGAN : {customer.id}</strong>
        </header>
        <div className="potential-detail-grid">
          <div>
            <DetailRows
              title="Informasi Pelanggan"
              rows={[
                ['Nama Lengkap', customer.name],
                ['Nomor Telepon', customer.phone],
                ['Email', customer.email],
                ['Kunjungan Terakhir', customer.lastVisit],
                ['Total Kunjungan', `${customer.visits} kali`],
              ]}
            />
            <DetailRows
              title="Riwayat Kunjungan"
              rows={[
                ['Frekuensi', customer.visits >= 8 ? 'Rutin' : 'Belum rutin'],
                ['Terakhir Berkunjung', customer.lastVisit],
                ['Alasan Potensi', customer.reason],
              ]}
            />
          </div>
          <div>
            <DetailRows
              title="Analisis Potensi"
              rows={[
                ['Skor Potensi', formatScore(customer.score)],
                ['Status', isPotential ? 'Potensial' : 'Tidak Potensial'],
                ['Tanggal Acuan', referenceDate],
                ['Alasan Prediksi', customer.reason],
              ]}
            />
            <DetailRows
              title="Rekomendasi Tindak Lanjut"
              rows={[
                ['Saran', customer.recommendation],
                ['Jadwal Tindak Lanjut', customer.followUp],
              ]}
            />
          </div>
        </div>
      </article>
    </section>
  );
}

function PotentialCustomerEdit({ customer, onCancel, onSave }) {
  const [draft, setDraft] = useState({
    name: customer.name,
    phone: customer.phone,
    email: customer.email,
    score: String(customer.score),
    reason: customer.reason,
    lastVisit: customer.lastVisit,
    visits: String(customer.visits),
    recommendation: customer.recommendation,
    followUp: customer.followUp,
  });

  const updateDraft = (event) => {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: value }));
  };

  return (
    <section className="potential-edit-page" aria-label="Edit potensi pelanggan">
      <div className="potential-edit-heading">
        <button
          type="button"
          className="potential-back-button"
          onClick={onCancel}
          aria-label="Batal dan kembali"
        >
          <ArrowLeft size={20} />
        </button>
        <h2>Edit Potensi Pelanggan</h2>
      </div>
      <form
        className="potential-edit-form"
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            ...customer,
            ...draft,
            score: Number(draft.score),
            visits: Number(draft.visits),
          });
        }}
      >
        <div className="potential-edit-grid">
          <section className="potential-edit-card">
            <h3>Informasi Pelanggan</h3>
            <label>
              <span>Nama Lengkap</span>
              <input name="name" value={draft.name} onChange={updateDraft} required />
            </label>
            <label>
              <span>Nomor Telepon</span>
              <input name="phone" type="tel" value={draft.phone} onChange={updateDraft} />
            </label>
            <label>
              <span>Email</span>
              <input name="email" type="email" value={draft.email} onChange={updateDraft} />
            </label>
            <label>
              <span>Total Kunjungan</span>
              <input
                name="visits"
                type="number"
                min="0"
                value={draft.visits}
                onChange={updateDraft}
              />
            </label>
            <label>
              <span>Kunjungan Terakhir</span>
              <input name="lastVisit" value={draft.lastVisit} onChange={updateDraft} />
            </label>
          </section>
          <section className="potential-edit-card">
            <h3>Analisis Potensi</h3>
            <label>
              <span>Skor Potensi (%)</span>
              <input
                name="score"
                type="number"
                min="0"
                max="100"
                value={draft.score}
                onChange={updateDraft}
                required
              />
            </label>
            <label>
              <span>Alasan</span>
              <textarea name="reason" value={draft.reason} onChange={updateDraft} required />
            </label>
            <label>
              <span>Rekomendasi Tindak Lanjut</span>
              <textarea
                name="recommendation"
                value={draft.recommendation}
                onChange={updateDraft}
              />
            </label>
            <label>
              <span>Jadwal Tindak Lanjut</span>
              <input name="followUp" value={draft.followUp} onChange={updateDraft} />
            </label>
          </section>
        </div>
        <div className="potential-edit-actions">
          <button type="button" onClick={onCancel}>Batal</button>
          <button type="submit">Simpan Perubahan</button>
        </div>
      </form>
    </section>
  );
}

function PotentialCustomersPage() {
  const pageRef = useRef(null);
  const [customers, setCustomers] = useState(initialCustomers);
  const [view, setView] = useState('dashboard');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [originView, setOriginView] = useState('dashboard');
  const [editOrigin, setEditOrigin] = useState('list');
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [page, setPage] = useState(1);
  const [referenceDate, setReferenceDate] = useState('30 November 2026');

  const selectedCustomer = customers.find((customer) => customer.id === selectedCustomerId);
  const pageCustomers = customers.slice((page - 1) * 5, page * 5);

  useLayoutEffect(() => {
    const mainContent = pageRef.current?.closest('.main-content');
    if (!mainContent) {
      return undefined;
    }

    mainContent.scrollTop = 0;
    const frameId = requestAnimationFrame(() => {
      mainContent.scrollTop = 0;
    });

    return () => cancelAnimationFrame(frameId);
  }, [view, page]);
  const openDetail = (customer, source) => {
    setSelectedCustomerId(customer.id);
    setOriginView(source);
    setActiveMenuId(null);
    setView('detail');
  };

  const openEdit = (customer, source) => {
    setSelectedCustomerId(customer.id);
    setEditOrigin(source);
    setActiveMenuId(null);
    setView('edit');
  };

  const returnToOrigin = () => setView(originView);

  const saveCustomer = (updatedCustomer) => {
    setCustomers((current) => current.map((customer) => (
      customer.id === updatedCustomer.id ? updatedCustomer : customer
    )));
    setView(editOrigin);
  };

  const deleteCustomer = (customer) => {
    const confirmed = window.confirm(`Hapus data potensi pelanggan ${customer.name}?`);
    setActiveMenuId(null);

    if (!confirmed) {
      return;
    }

    setCustomers((current) => current.filter((item) => item.id !== customer.id));
    setPage((current) => Math.min(
      current,
      Math.max(1, Math.ceil((customers.length - 1) / 5)),
    ));
  };

  return (
    <div className="potential-screen" ref={pageRef}>
      <PageHeader />

      {view === 'dashboard' && (
        <main className="potential-dashboard">
          <div className="potential-toolbar">
            <label>
              <span>Tanggal Acuan:</span>
              <select
                value={referenceDate}
                onChange={(event) => setReferenceDate(event.target.value)}
              >
                <option>30 November 2026</option>
                <option>31 Oktober 2026</option>
                <option>30 September 2026</option>
              </select>
            </label>
          </div>

          <div className="potential-overview">
            <section className="potential-kpi-card">
              <h2>Pelanggan Berpotensi</h2>
              <strong>78</strong>
              <span>dari 125 pelanggan</span>
              <b>62,4%</b>
            </section>
            <section className="potential-distribution-card">
              <h2>Distribusi Potensi</h2>
              <div className="potential-chart">
                <div className="potential-donut">
                  <span><strong>125</strong>Total</span>
                </div>
                <ul>
                  <li><i className="potential-legend-positive" />Potensial</li>
                  <li><i className="potential-legend-negative" />Tidak Potensial</li>
                </ul>
              </div>
            </section>
          </div>

          <section className="potential-dashboard-list">
            <div className="potential-list-heading">
              <h2>Daftar Pelanggan Potensial</h2>
              <button type="button" onClick={() => setView('list')}>Lihat Semua</button>
            </div>
            <PotentialTable
              customers={customers.slice(0, 2)}
              page={1}
              totalCount={customers.length}
              onPageChange={setPage}
              onOpenDetail={(customer) => openDetail(customer, 'dashboard')}
              onOpenEdit={(customer) => openEdit(customer, 'dashboard')}
              onDelete={deleteCustomer}
              activeMenuId={activeMenuId}
              onToggleMenu={(id) => setActiveMenuId((current) => current === id ? null : id)}
              showPagination={false}
            />
          </section>
        </main>
      )}

      {view === 'list' && (
        <main className="potential-list-page">
          <div className="potential-list-page-heading">
            <button
              type="button"
              className="potential-back-button"
              onClick={() => setView('dashboard')}
              aria-label="Kembali ke ringkasan potensi pelanggan"
            >
              <ArrowLeft size={20} />
            </button>
            <h2>Daftar Pelanggan Potensial</h2>
          </div>
          <PotentialTable
            customers={pageCustomers}
            page={page}
            totalCount={customers.length}
            onPageChange={setPage}
            onOpenDetail={(customer) => openDetail(customer, 'list')}
            onOpenEdit={(customer) => openEdit(customer, 'list')}
            onDelete={deleteCustomer}
            activeMenuId={activeMenuId}
            onToggleMenu={(id) => setActiveMenuId((current) => current === id ? null : id)}
            showPagination
          />
        </main>
      )}

      {view === 'detail' && selectedCustomer && (
        <PotentialCustomerDetail
          customer={selectedCustomer}
          referenceDate={referenceDate}
          onBack={returnToOrigin}
          onEdit={() => openEdit(selectedCustomer, 'detail')}
        />
      )}

      {view === 'edit' && selectedCustomer && (
        <PotentialCustomerEdit
          key={selectedCustomer.id}
          customer={selectedCustomer}
          onCancel={() => setView(editOrigin)}
          onSave={saveCustomer}
        />
      )}
    </div>
  );
}

export default PotentialCustomersPage;
