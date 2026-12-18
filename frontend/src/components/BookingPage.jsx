import { useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  Plus,
} from 'lucide-react';
import BookingForm from './BookingForm';
import BookingListPage from './BookingListPage';
import '../styles/BookingPage.css';

const serviceOptions = [
  { name: 'Akupuntur Wajah', duration: '60' },
  { name: 'Akupuntur Slimming', duration: '60' },
  { name: 'Akupuntur Tubuh', duration: '60' },
  { name: 'Bekam', duration: '60' },
  { name: 'Massage Full Body + Totok Wajah', duration: '90' },
  { name: 'Totok Wajah', duration: '30' },
  { name: 'Massage Full Body', duration: '60' },
  { name: 'Akupuntur Kecantikan', duration: '30' },
];

const initialBookings = [
  {
    id: 'booking-1',
    name: 'Novita',
    date: '2026-11-08',
    time: '08:00',
    service: 'Akupuntur Tubuh',
    duration: '60',
    price: '',
    status: 'Dikonfirmasi',
    complaint: '',
  },
  {
    id: 'booking-2',
    name: 'Budi Santoso',
    date: '2026-11-08',
    time: '09:30',
    service: 'Bekam',
    duration: '60',
    price: '',
    status: 'Menunggu',
    complaint: '',
  },
  {
    id: 'booking-3',
    name: 'Nadia Safira',
    date: '2026-10-12',
    time: '10:00',
    service: 'Akupuntur Slimming',
    duration: '30',
    price: '',
    status: 'Dikonfirmasi',
    complaint: 'Nyeri di bagian badan akibat kelelahan dan wajah terasa tegang dan kaku',
  },
  {
    id: 'booking-4',
    name: 'Rudy Hartanto',
    date: '2026-11-05',
    time: '10:30',
    service: 'Akupuntur Tubuh',
    duration: '60',
    price: '',
    status: 'Dikonfirmasi',
    complaint: 'Nyeri di seluruh bagian tubuh akibat aktivitas terlalu berat',
  },
  {
    id: 'booking-5',
    name: 'Dewi Lestari',
    date: '2026-11-01',
    time: '08:00',
    service: 'Akupuntur Tubuh',
    duration: '60',
    price: '',
    status: 'Dikonfirmasi',
    complaint: 'Nyeri bagian tubuh akibat kelelahan',
  },
  {
    id: 'booking-6',
    name: 'Siti Rahma',
    date: '2026-10-10',
    time: '09:00',
    service: 'Akupuntur Wajah',
    duration: '60',
    price: '',
    status: 'Menunggu',
    complaint: 'Keluhan nyeri pada bagian wajah',
  },
  {
    id: 'booking-7',
    name: 'Rudi Hartanto',
    date: '2026-10-06',
    time: '13:00',
    service: 'Massage Full Body',
    duration: '60',
    price: '',
    status: 'Dikonfirmasi',
    complaint: 'Badan terasa pegal dan kaku',
  },
  {
    id: 'booking-8',
    name: 'Andi Wijaya',
    date: '2026-10-02',
    time: '14:30',
    service: 'Bekam',
    duration: '60',
    price: '',
    status: 'Menunggu',
    complaint: 'Nyeri pada bagian leher',
  },
  {
    id: 'booking-9',
    name: 'Maya Putri',
    date: '2026-09-28',
    time: '11:00',
    service: 'Totok Wajah',
    duration: '30',
    price: '',
    status: 'Dikonfirmasi',
    complaint: 'Wajah terasa tegang',
  },
  {
    id: 'booking-10',
    name: 'Rina Amelia',
    date: '2026-09-20',
    time: '08:30',
    service: 'Akupuntur Slimming',
    duration: '60',
    price: '',
    status: 'Menunggu',
    complaint: 'Ingin melakukan perawatan slimming',
  },
];

const emptyForm = {
  name: '',
  date: '',
  time: '',
  status: 'Menunggu',
  complaint: '',
  service: '',
  duration: '',
  price: '',
};

const toDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatBookingDate = (date) => {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
};

const calendarDays = (month) => {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(firstDay);
  start.setDate(firstDay.getDate() - firstDay.getDay());

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
};

function BookingPage() {
  const [bookings, setBookings] = useState(initialBookings);
  const [month, setMonth] = useState(new Date(2026, 10, 1));
  const [selectedDate, setSelectedDate] = useState('2026-11-08');
  const [hasDateFilter, setHasDateFilter] = useState(false);
  const [view, setView] = useState('calendar');
  const [showAllBookings, setShowAllBookings] = useState(false);
  const [activeBooking, setActiveBooking] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [notice, setNotice] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const startNewBooking = () => {
    setActiveBooking(null);
    setForm({
      ...emptyForm,
      date: selectedDate || toDateKey(new Date(2026, 10, 10)),
    });
    setNotice('');
    setView('add');
  };

  const editBooking = (booking) => {
    setActiveBooking(booking);
    setForm({ ...booking });
    setSelectedBookingId(null);
    setNotice('');
    setView('edit');
  };

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const openBookingDetail = (booking) => {
    setSelectedBookingId(booking.id);
  };

  const saveBookingDetail = (updatedBooking) => {
    setBookings((current) => current.map((booking) => (
      booking.id === updatedBooking.id ? updatedBooking : booking
    )));
  };

  const deleteBooking = () => {
    if (!deleteTarget) {
      return;
    }
    const remaining = bookings.filter((booking) => booking.id !== deleteTarget.id);
    setBookings(remaining);
    if (selectedBookingId === deleteTarget.id) {
      const nextSelection = remaining[0] ?? null;
      setSelectedBookingId(nextSelection?.id ?? null);
    }
    setDeleteTarget(null);
  };

  const selectService = (event) => {
    const service = serviceOptions.find((option) => option.name === event.target.value);
    setForm((current) => ({
      ...current,
      service: event.target.value,
      duration: service?.duration ?? current.duration,
    }));
  };

  const saveBooking = (event) => {
    event.preventDefault();
    const booking = {
      ...form,
      id: activeBooking?.id ?? `booking-${Date.now()}`,
    };

    setBookings((current) => (
      activeBooking
        ? current.map((item) => (item.id === activeBooking.id ? booking : item))
        : [booking, ...current]
    ));
    setSelectedDate(booking.date);
    setHasDateFilter(false);
    setNotice(activeBooking ? 'Perubahan booking berhasil disimpan.' : 'Booking berhasil ditambahkan.');
    setView('calendar');
    setShowAllBookings(false);
    setActiveBooking(null);
  };

  const displayedBookings = hasDateFilter
    ? bookings.filter((booking) => booking.date === selectedDate)
    : bookings.slice(0, 3);
  const selectedBooking = bookings.find((booking) => booking.id === selectedBookingId) ?? null;
  const days = calendarDays(month);
  const monthLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(month);

  const changeMonth = (amount) => {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  };

  const returnToBookings = () => {
    setView('calendar');
    setShowAllBookings(false);
    setSelectedBookingId(null);
  };

  const renderBookingCard = (booking) => (
    <article className="booking-card" key={booking.id}>
      <Bell className="booking-card-icon" size={38} aria-hidden="true" />
      <div className="booking-card-details">
        <span className="booking-card-meta">
          <strong>{formatBookingDate(booking.date)}</strong>
          <strong>{booking.time}</strong>
        </span>
        <span className="booking-customer">{booking.name}</span>
        <span className="booking-service-meta">
          <span>{booking.service}</span>
          <span>{booking.duration} menit</span>
        </span>
        <span className="booking-price-note">Harga sesuai katalog</span>
      </div>
      <span className={`booking-status ${booking.status === 'Dikonfirmasi' ? 'confirmed' : 'pending'}`}>
        {booking.status}
      </span>
    </article>
  );

  return (
    <div className="booking-screen">
      <header className="page-header booking-page-header">
        <div>
          <h1>Booking</h1>
          <p>Kelola jadwal booking pelanggan</p>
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

      {view === 'add' || view === 'edit' ? (
        <section className="booking-workspace booking-form-workspace">
          <BookingForm
            mode={view}
            form={form}
            serviceOptions={serviceOptions}
            onChange={updateForm}
            onServiceChange={selectService}
            onSubmit={saveBooking}
            onCancel={returnToBookings}
          />
        </section>
      ) : showAllBookings ? (
        <BookingListPage
          bookings={bookings}
          serviceOptions={serviceOptions}
          selectedBooking={selectedBooking}
          onBack={returnToBookings}
          onEdit={editBooking}
          onOpenDetail={openBookingDetail}
          onDeleteRequest={setDeleteTarget}
          onCloseDetail={() => setSelectedBookingId(null)}
          onSaveDetail={saveBookingDetail}
        />
      ) : (
        <section className="booking-workspace booking-calendar-workspace">
          <button type="button" className="booking-add-button" onClick={startNewBooking}>
            <Plus size={18} />
            Tambah Booking
          </button>

          {notice && <p className="booking-notice" role="status">{notice}</p>}

          <div className="booking-main-grid">
            <section className="booking-calendar-panel" aria-label="Kalender booking">
              <div className="booking-calendar">
                <header className="booking-calendar-header">
                  <button type="button" onClick={() => changeMonth(-1)} aria-label="Bulan sebelumnya">
                    <ChevronLeft size={17} />
                  </button>
                  <h2>{monthLabel}</h2>
                  <button type="button" onClick={() => changeMonth(1)} aria-label="Bulan berikutnya">
                    <ChevronRight size={17} />
                  </button>
                </header>

                <div className="booking-weekdays" aria-hidden="true">
                  {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day) => (
                    <span key={day}>{day}</span>
                  ))}
                </div>

                <div className="booking-calendar-days">
                  {days.map((day) => {
                    const dateKey = toDateKey(day);
                    const isCurrentMonth = day.getMonth() === month.getMonth();
                    const isSelected = dateKey === selectedDate;
                    const hasBooking = bookings.some((booking) => booking.date === dateKey);
                    return (
                      <button
                        type="button"
                        className={[
                          'booking-calendar-day',
                          isCurrentMonth ? '' : 'outside-month',
                          isSelected ? 'selected' : '',
                          hasBooking ? 'has-booking' : '',
                        ].filter(Boolean).join(' ')}
                        key={dateKey}
                        onClick={() => {
                          setSelectedDate(dateKey);
                          setHasDateFilter(true);
                        }}
                        aria-pressed={isSelected}
                        aria-label={`${day.getDate()} ${new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(day)}${hasBooking ? ', ada booking' : ''}`}
                      >
                        {day.getDate()}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="booking-list-panel" aria-label="Daftar booking">
              <div className="booking-list-heading">
                <h2>Daftar Booking</h2>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBookingId(null);
                    setShowAllBookings(true);
                  }}
                >
                  Lihat Semua
                </button>
              </div>
              <div className="booking-list">
                {displayedBookings.map(renderBookingCard)}
                {displayedBookings.length === 0 && (
                  <p className="booking-empty">Tidak ada booking pada tanggal ini.</p>
                )}
              </div>
            </section>
          </div>
        </section>
      )}
      {deleteTarget && (
        <div className="booking-delete-backdrop" role="presentation">
          <section className="booking-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="booking-delete-title">
            <h2 id="booking-delete-title">Hapus booking?</h2>
            <p>Booking atas nama {deleteTarget.name} akan dihapus.</p>
            <div className="booking-delete-actions">
              <button type="button" className="booking-cancel-button" onClick={() => setDeleteTarget(null)}>
                Batal
              </button>
              <button type="button" className="booking-delete-confirm" onClick={deleteBooking}>
                Hapus
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default BookingPage;
