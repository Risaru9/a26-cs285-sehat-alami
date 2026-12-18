import { useState } from 'react';
import { Bell, ChevronRight, CircleUserRound, X } from 'lucide-react';
import BookingReminderDetail from './BookingReminderDetail';
import '../styles/BookingReminderPage.css';

const reminders = [
  {
    id: 'reminder-novita',
    date: '2026-11-08',
    time: '08:00',
    name: 'Novita',
    service: 'Akupuntur Wajah',
    serviceLabel: 'Akupuntur',
    duration: '60',
    bookingStatus: 'Dikonfirmasi',
    complaint: '',
    price: '',
    status: '30 Menit Lagi',
    urgency: 'soon',
  },
  {
    id: 'reminder-budi',
    date: '2026-11-08',
    time: '09:30',
    name: 'Budi Susanto',
    service: 'Bekam',
    serviceLabel: 'Bekam',
    duration: '60',
    bookingStatus: 'Menunggu',
    complaint: '',
    price: '',
    status: '1 Jam Lagi',
    urgency: 'later',
  },
  {
    id: 'reminder-dewi',
    date: '2026-11-01',
    time: '11:00',
    name: 'Dewi Lestari',
    service: 'Akupuntur Tubuh',
    serviceLabel: 'Akupuntur tubuh',
    duration: '60',
    bookingStatus: 'Selesai',
    complaint: '',
    price: '',
    status: 'Selesai',
    urgency: 'complete',
  },
  {
    id: 'reminder-rudy',
    date: '2026-11-01',
    time: '13:30',
    name: 'Rudy Hartanto',
    service: 'Terapi Herbal',
    serviceLabel: 'Terapi Herbal',
    duration: '60',
    bookingStatus: 'Selesai',
    complaint: '',
    price: '',
    status: 'Selesai',
    urgency: 'complete',
  },
  {
    id: 'reminder-nadia',
    date: '2026-10-12',
    time: '08:00',
    name: 'Nadia Safira',
    service: 'Akupuntur Slimming',
    serviceLabel: 'Akupuntur Slimming',
    duration: '30',
    bookingStatus: 'Selesai',
    complaint: '',
    price: '',
    status: 'Selesai',
    urgency: 'complete',
  },
];

const formatReminderDate = (date) => {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
};

const formatReminderTime = (time) => time.replace(':', '.');

function BookingReminderPage() {
  const [showAll, setShowAll] = useState(false);
  const [bookingReminders, setBookingReminders] = useState(reminders);
  const [selectedReminderId, setSelectedReminderId] = useState(() => {
    const requestedId = new URLSearchParams(window.location.search).get('reminder');
    return reminders.some((reminder) => reminder.id === requestedId) ? requestedId : null;
  });
  const visibleReminders = bookingReminders.slice(0, 2);
  const selectedReminder = bookingReminders.find(
    (reminder) => reminder.id === selectedReminderId,
  ) ?? null;

  const saveReminder = (updatedReminder) => {
    setBookingReminders((current) => current.map((reminder) => (
      reminder.id === updatedReminder.id ? updatedReminder : reminder
    )));
  };

  const closeReminderDetail = () => {
    setSelectedReminderId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('reminder');
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  };

  return (
    <div className="booking-reminder-screen">
      <header className="page-header booking-reminder-header">
        <div>
          <h1>Pengingat Booking</h1>
          <p>Daftar booking pelanggan terdekat</p>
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

      {selectedReminder ? (
        <BookingReminderDetail
          key={selectedReminder.id}
          booking={selectedReminder}
          onBack={closeReminderDetail}
          onSave={saveReminder}
        />
      ) : (
      <main className={`booking-reminder-panels${showAll ? ' with-all' : ''}`}>
        <section className="booking-reminder-list-panel" aria-labelledby="upcoming-bookings-title">
          <div className="booking-reminder-list-heading">
            <h2 id="upcoming-bookings-title">Booking Terdekat</h2>
            <button type="button" onClick={() => setShowAll((current) => !current)}>
              Lihat Semua
            </button>
          </div>

          <div className="booking-reminder-list">
            {visibleReminders.map((reminder) => (
              <button
                type="button"
                className="booking-reminder-card"
                key={reminder.id}
                onClick={() => setSelectedReminderId(reminder.id)}
                aria-label={`Detail pengingat booking ${reminder.name}`}
              >
                <Bell className="booking-reminder-card-icon" size={40} aria-hidden="true" />
                <div className="booking-reminder-copy">
                  <div className="booking-reminder-date">
                    <strong>{formatReminderDate(reminder.date)}</strong>
                    <strong>{formatReminderTime(reminder.time)}</strong>
                  </div>
                  <span className="booking-reminder-name">{reminder.name}</span>
                  <span className="booking-reminder-service">
                    {reminder.serviceLabel}
                    <span>{reminder.duration} menit</span>
                  </span>
                  <small>Harga sesuai katalog</small>
                </div>
                <span className={`booking-reminder-status ${reminder.urgency}`}>
                  {reminder.status}
                </span>
              </button>
            ))}
          </div>
        </section>

        {showAll && (
          <section className="booking-reminder-all-panel" aria-labelledby="all-bookings-title">
            <div className="booking-reminder-all-heading">
              <h2 id="all-bookings-title">Booking Terdekat</h2>
              <button
                type="button"
                aria-label="Tutup daftar booking"
                onClick={() => setShowAll(false)}
              >
                <X size={15} />
              </button>
            </div>
            <div className="booking-reminder-all-list">
              {bookingReminders.map((reminder) => (
                <button
                  type="button"
                  className="booking-reminder-all-card"
                  key={reminder.id}
                  onClick={() => setSelectedReminderId(reminder.id)}
                  aria-label={`Detail pengingat booking ${reminder.name}`}
                >
                  <Bell className="booking-reminder-all-icon" size={30} aria-hidden="true" />
                  <div className="booking-reminder-all-copy">
                    <div className="booking-reminder-date">
                      <strong>{formatReminderDate(reminder.date)}</strong>
                      <strong>{formatReminderTime(reminder.time)}</strong>
                    </div>
                    <span className="booking-reminder-name">{reminder.name}</span>
                    <span className="booking-reminder-service">
                      {reminder.serviceLabel}
                      <span>{reminder.duration} menit</span>
                    </span>
                    <small>Harga sesuai katalog</small>
                  </div>
                  <span className={`booking-reminder-status ${reminder.urgency}`}>
                    {reminder.status}
                  </span>
                  <ChevronRight className="booking-reminder-all-chevron" size={16} aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="booking-reminder-notification-panel" aria-labelledby="notification-title">
          <h2 id="notification-title">
            <Bell size={18} aria-hidden="true" />
            Notifikasi
          </h2>
          <p>Pengingat booking akan muncul 30 menit sebelum jadwal</p>
          <a className="booking-reminder-settings-button" href="/pengaturan">
            Atur Notifikasi
          </a>
        </section>
      </main>
      )}
    </div>
  );
}

export default BookingReminderPage;
