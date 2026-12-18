import { useState } from 'react';
import {
  Bell,
  ChevronRight,
  CircleUserRound,
  Send,
} from 'lucide-react';
import '../styles/DashboardPage.css';

const trendRanges = {
  '7 Hari Terakhir': {
    values: [120, 160, 140, 210, 190, 260, 230],
    labels: ['7 Des', '8 Des', '9 Des', '10 Des', '11 Des', '12 Des', '13 Des'],
  },
  '30 Hari Terakhir': {
    values: [190, 300, 230, 70, 200, 210, 180],
    labels: ['1 Nov', '4 Nov', '8 Nov', '12 Nov', '16 Nov', '20 Nov', '24 Nov'],
  },
  '90 Hari Terakhir': {
    values: [100, 230, 160, 275, 250, 350, 280],
    labels: ['15 Sep', '30 Sep', '15 Okt', '30 Okt', '15 Nov', '30 Nov', '13 Des'],
  },
};

const bookingReminders = [
  { id: 'reminder-novita', status: 'Dalam 30 Menit', time: '08.00', name: 'Novita', treatment: 'Akupuntur' },
  { id: 'reminder-budi', status: '1 Jam Lagi', time: '09.30', name: 'Budi Susanto', treatment: 'Bekam' },
  { id: 'reminder-dewi', status: 'Hari Ini', time: '11.00', name: 'Dewi Lestari', treatment: 'Akupuntur Tubuh' },
  { id: 'reminder-rudy', status: 'Hari Ini', time: '13.30', name: 'Rudy Hartanto', treatment: 'Terapi Herbal' },
];

const potentialCustomers = [
  { name: 'Dewi Lestari', score: '92%', reason: 'Riwayat Kunjungan Rutin' },
  { name: 'Budi Susanto', score: '86%', reason: 'Riwayat Kunjungan Rutin' },
];

function PageHeader() {
  return (
    <header className="page-header dashboard-page-header">
      <div>
        <h1>Selamat Datang</h1>
        <p>Hallo, Admin Akupuntur Sehat Alami</p>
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

function VisitTrendCard() {
  const [range, setRange] = useState('30 Hari Terakhir');
  const trend = trendRanges[range];
  const points = trend.values.map((value, index) => ({
    x: 48 + index * 50,
    y: 148 - (value / 400) * 132,
  }));
  const pointList = points.map(({ x, y }) => `${x},${y}`).join(' ');
  const areaPath = `M ${points[0].x},148 L ${pointList.replaceAll(' ', ' L ')} L ${points.at(-1).x},148 Z`;

  return (
    <section className="dashboard-home-card dashboard-trend-card">
      <div className="dashboard-card-heading">
        <h2>Tren Kunjungan</h2>
        <select
          value={range}
          onChange={(event) => setRange(event.target.value)}
          aria-label="Rentang tren kunjungan"
        >
          {Object.keys(trendRanges).map((rangeOption) => (
            <option key={rangeOption}>{rangeOption}</option>
          ))}
        </select>
      </div>
      <div className="dashboard-trend-chart">
        <svg
          viewBox="0 0 390 180"
          role="img"
          aria-label={`Grafik tren kunjungan, ${range}`}
          preserveAspectRatio="none"
        >
          {[16, 49, 82, 115, 148].map((y, index) => (
            <g key={y}>
              <line x1="42" x2="360" y1={y} y2={y} className="dashboard-chart-gridline" />
              <text x="35" y={y + 3} textAnchor="end" className="dashboard-chart-label">
                {(4 - index) * 100}
              </text>
            </g>
          ))}
          <path d={areaPath} className="dashboard-chart-area" />
          <polyline points={pointList} className="dashboard-chart-line" />
          {points.map(({ x, y }) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="3" className="dashboard-chart-point" />
          ))}
          {trend.labels.map((label, index) => (
            <text
              key={label}
              x={points[index].x}
              y="168"
              textAnchor="middle"
              className="dashboard-chart-label"
            >
              {label}
            </text>
          ))}
        </svg>
      </div>
    </section>
  );
}

function PotentialDistributionCard() {
  return (
    <section className="dashboard-home-card dashboard-distribution-card">
      <h2>Distribusi Potensi</h2>
      <div className="dashboard-distribution-chart">
        <div className="dashboard-donut">
          <span><strong>68</strong>Total</span>
        </div>
        <ul>
          <li><i className="dashboard-legend-potential" />Potensial</li>
          <li><i className="dashboard-legend-not-potential" />Tidak Potensial</li>
        </ul>
      </div>
    </section>
  );
}

function BookingReminderCard() {
  return (
    <section className="dashboard-home-card dashboard-booking-card">
      <div className="dashboard-booking-heading">
        <h2>Pengingat Booking</h2>
        <a href="/pengingat-booking">Lihat Semua</a>
      </div>
      <div className="dashboard-booking-list">
        {bookingReminders.slice(0, 2).map((reminder) => (
          <article className="dashboard-booking-reminder" key={reminder.id}>
            <Bell className="dashboard-reminder-icon" size={38} aria-hidden="true" />
            <div className="dashboard-reminder-copy">
              <strong>{reminder.status}</strong>
              <b>Jam : {reminder.time}</b>
              <span>{reminder.name}</span>
              <small>{reminder.treatment}</small>
            </div>
            <a
              className="dashboard-reminder-detail-link"
              href={`/pengingat-booking?reminder=${encodeURIComponent(reminder.id)}`}
              aria-label={`Buka detail pengingat booking ${reminder.name}`}
              title={`Buka detail pengingat booking ${reminder.name}`}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}

function PotentialCustomerCard() {
  return (
    <section className="dashboard-home-card dashboard-potential-card">
      <div className="dashboard-potential-heading">
        <h2>Pelanggan Potensial</h2>
        <a href="/potensi-pelanggan">
          Lihat Semua <ChevronRight size={13} aria-hidden="true" />
        </a>
      </div>
      <div className="dashboard-potential-table-wrap">
        <table className="dashboard-potential-table">
          <thead>
            <tr>
              <th scope="col">Nama</th>
              <th scope="col">Skor Potensi</th>
              <th scope="col">Alasan</th>
              <th scope="col"><span className="visually-hidden">Lihat detail</span></th>
            </tr>
          </thead>
          <tbody>
            {potentialCustomers.map((customer) => (
              <tr key={customer.name}>
                <td>{customer.name}</td>
                <td><span className="dashboard-score-badge">{customer.score}</span></td>
                <td>{customer.reason}</td>
                <td>
                  <a
                    href="/potensi-pelanggan"
                    aria-label={`Lihat potensi ${customer.name}`}
                  >
                    <ChevronRight size={14} />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function DashboardChatbotCard() {
  const [question, setQuestion] = useState('');

  const openChatbot = (event) => {
    event.preventDefault();
    const cleanQuestion = question.trim();
    const target = cleanQuestion
      ? `/chatbot-ai?question=${encodeURIComponent(cleanQuestion)}`
      : '/chatbot-ai';
    window.location.href = target;
  };

  return (
    <section className="dashboard-home-card dashboard-chatbot-card">
      <h2>Chatbot AI</h2>
      <p className="dashboard-chatbot-greeting">
        Hai, Ada yang bisa saya bantu terkait data praktik atau informasi layanan ?
      </p>
      <form className="dashboard-chatbot-composer" onSubmit={openChatbot}>
        <input
          type="text"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Tanyakan sesuatu disini......."
          aria-label="Tulis pertanyaan untuk chatbot"
        />
        <button type="submit" aria-label="Buka Chatbot AI">
          <Send size={17} />
        </button>
      </form>
    </section>
  );
}

function DashboardPage() {
  return (
    <div className="dashboard-home-screen">
      <PageHeader />
      <main className="dashboard-home-content">
        <div className="dashboard-top-grid">
          <VisitTrendCard />
          <PotentialDistributionCard />
          <BookingReminderCard />
        </div>
        <div className="dashboard-bottom-grid">
          <PotentialCustomerCard />
          <DashboardChatbotCard />
        </div>
      </main>
    </div>
  );
}

export default DashboardPage;
