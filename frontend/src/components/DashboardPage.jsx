import { useState } from 'react';
import {
  Activity, CalendarDays, BellRing, Users, ChartNoAxesCombined, ChevronRight,
  ArrowUpRight, Sparkles, Send, Clock3, Info,
} from 'lucide-react';
import { getAuth, pendingKey } from '../chatApi';
import { useAccountPreferences } from '../accountPreferences';
import { useAction,useResource,request,todayWib,formatDate } from '../workspaceApi';
import '../styles/DashboardPage.css';
import '../styles/LiveWorkspace.css';

const trendRanges={'7 Hari Terakhir':7,'30 Hari Terakhir':30,'90 Hari Terakhir':90};
function chartData(rows) {
  const values=Array(7).fill(0),labels=Array(7).fill('—');
  rows.forEach((row,index)=>{const bucket=Math.min(6,Math.floor(index*7/rows.length));values[bucket]+=row.completed_visits;if(labels[bucket]==='—')labels[bucket]=formatDate(row.date).split(' ').slice(0,2).join(' ');});
  return {values,labels};
}
const fmt = new Intl.NumberFormat('id-ID');

function PageHeader() {
  const auth = getAuth();
  const preferences = useAccountPreferences();
  const timeZones = { WIB: 'Asia/Jakarta', WITA: 'Asia/Makassar', WIT: 'Asia/Jayapura' };
  const date = new Intl.DateTimeFormat('id-ID', {
    timeZone: timeZones[preferences.timezone], weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date());
  return (
    <header className="overview-header">
      <div>
        <p className="overview-date"><CalendarDays size={15} />{date} · {preferences.timezone}</p>
        <h1>Dashboard</h1>
        <p className="overview-welcome">Selamat datang, {preferences.fullName || auth?.user?.name || 'Admin'}. Pantau operasional Sehat Alami.</p>
      </div>
      <div className="overview-actions">
        {auth?.user.role==='admin'&&<a className="overview-icon-button" href="/pengingat-booking" aria-label="Pengingat booking"><BellRing size={20} /></a>}
        {auth?.user.role==='admin'?<a className="overview-primary" href="/booking"><CalendarDays size={18} /> Kelola booking <ArrowUpRight size={16} /></a>:<a className="overview-primary" href="/potensi-pelanggan"><Users size={18}/> Potensi pelanggan</a>}
      </div>
    </header>
  );
}

function SummaryCards({ trend, range, metrics, predictions }) {
  const cards = [
    { label: 'Kunjungan pada grafik', value: fmt.format(trend.values.reduce((sum, value) => sum + value, 0)), detail: range, icon: Activity, tone: 'sand' },
    { label: 'Booking terjadwal', value: metrics?.scheduled_bookings??'—', detail: range, icon: CalendarDays, tone: 'cream' },
    { label: 'Booking tidak hadir', value: metrics?.absent_bookings??'—', detail: range, icon: BellRing, tone: 'amber' },
    { label: 'Skor prediksi tersedia', value: predictions?.evaluated??'—', detail: 'Prediksi 30 hari', icon: Users, tone: 'green' },
  ];
  return (
    <section aria-label="Ringkasan operasional" className="overview-stats">
      {cards.map(({ label, value, detail, icon: Icon, tone }) => (
        <article className="overview-stat" key={label}>
          <div className={'overview-stat-icon ' + tone}><Icon size={21} strokeWidth={1.8} /></div>
          <div className="overview-stat-copy">
            <p>{label}</p>
            <strong>{value}</strong>
            <span>{detail}</span>
          </div>
        </article>
      ))}
    </section>
  );
}

function VisitTrendCard({ range, onRangeChange, trend, fromDate, toDate }) {
  const maxValue = Math.max(4, Math.ceil(Math.max(...trend.values)/4)*4);
  const points = trend.values.map((value, index) => ({ x: 48 + index * 82, y: 190 - value / maxValue * 165 }));
  const [selectedPoint, setSelectedPoint] = useState(null);
  const pointList = points.map(({ x, y }) => x + ',' + y).join(' ');
  const areaPath = 'M 48,190 L ' + pointList.replaceAll(' ', ' L ') + ' L ' + points.at(-1).x + ',190 Z';
  const selected = selectedPoint === null ? null : trend.values[selectedPoint];
  return (
    <section className="overview-card trend-card" aria-labelledby="trend-title">
      <div className="overview-card-heading">
        <div>
          <h2 id="trend-title">Tren kunjungan</h2>
          <p>{formatDate(fromDate)} – {formatDate(toDate)} · kunjungan selesai</p>
        </div>
        <label className="overview-select-label">
          <span className="overview-sr-only">Rentang tren kunjungan</span>
          <select value={range} onChange={(event) => { setSelectedPoint(null); onRangeChange(event.target.value); }} aria-label="Rentang tren kunjungan">
            {Object.keys(trendRanges).map((option) => <option key={option}>{option}</option>)}
          </select>
        </label>
      </div>
      <div className="trend-summary">
        <div>
          <span>{selected === null ? 'Total pada grafik' : trend.labels[selectedPoint]}</span>
          <strong>{fmt.format(selected === null ? trend.values.reduce((sum, v) => sum + v, 0) : selected)}</strong>
        </div>
        <span className="trend-key"><i /> Kunjungan</span>
      </div>
      <div className="overview-chart">
        <svg viewBox="0 0 568 222" role="img" aria-label={'Grafik tren kunjungan ' + range + ', ' + trend.values.map((value, i) => trend.labels[i] + ': ' + value).join(', ')}>
          <defs>
            <linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#805d43" stopOpacity=".22" />
              <stop offset="100%" stopColor="#805d43" stopOpacity=".025" />
            </linearGradient>
          </defs>
          {[25, 66.25, 107.5, 148.75, 190].map((y, index) => (
            <g key={y}>
              <line x1="48" x2="542" y1={y} y2={y} className="trend-gridline" />
              <text x="37" y={y + 4} textAnchor="end" className="trend-axis-label">{Math.round((4 - index) * maxValue / 4)}</text>
            </g>
          ))}
          <path d={areaPath} fill="url(#trendFill)" />
          <polyline points={pointList} className="trend-line" />
          {points.map(({ x, y }, i) => (
            <g key={i}>
              <circle cx={x} cy={y} r={selectedPoint === i ? 5.5 : 3.5} className="trend-point" />
              <circle cx={x} cy={y} r="13" fill="transparent" className="trend-target"
                tabIndex={0} aria-label={trend.labels[i] + ': ' + trend.values[i] + ' kunjungan'}
                onMouseEnter={() => setSelectedPoint(i)} onMouseLeave={() => setSelectedPoint(null)}
                onFocus={() => setSelectedPoint(i)} onBlur={() => setSelectedPoint(null)}>
                <title>{trend.labels[i]}: {trend.values[i]}</title>
              </circle>
              <text x={x} y="212" textAnchor="middle" className="trend-axis-label">{trend.labels[i]}</text>
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}

function PotentialCard({predictions}) {
  const samplePotential={total:predictions?.evaluated??0,potential:predictions?.potential??0};
  const samplePotentialRate=samplePotential.total?samplePotential.potential/samplePotential.total*100:0;
  const potentialCustomers=(predictions?.patients||[]).filter(x=>x.potential_customer).slice(0,3).map(x=>({id:x.id,name:x.name,score:(x.return_probability*100).toFixed(2)+'%',reason:x.prediction_reason||'Skor model'}));

  return (
    <section className="overview-card potential-card" aria-labelledby="potential-title">
      <div className="overview-card-heading">
        <div>
          <h2 id="potential-title">Potensi pelanggan</h2>
          <p>Tanggal acuan {formatDate(predictions?.reference_date)} · {predictions?.model_version || 'Model belum dijalankan'}{predictions?.run_id && ` · Hasil #${predictions.run_id}`}</p>
        </div>
        <a href="/potensi-pelanggan" className="overview-text-link">Lihat semua <ChevronRight size={16} /></a>
      </div>
      {predictions?.needs_refresh && <p className="prediction-warning">Prediksi perlu diperbarui. {predictions.changed_patients} pelanggan berubah pada tanggal acuan.{predictions.newer_data_available && ' Data terbaru tersedia hingga ' + formatDate(predictions.latest_data_date) + '.'}{predictions.forecast_expired && ' Periode target sudah berakhir.'}</p>}
      <p className="overview-note">Target sampai {formatDate(predictions?.target_end_date)}. Hasil aktual: {predictions?.evaluation_returned ?? '-'} kembali, {predictions?.evaluation_not_returned ?? '-'} tidak kembali, {predictions?.evaluation_pending ?? '-'} menunggu evaluasi.</p>
      <div className="potential-overview-grid">
        <div className="potential-distribution">
          <div className="overview-donut" role="img" aria-label={`${samplePotential.total} skor tersedia, ${samplePotential.potential} prioritas tindak lanjut`} style={{ '--potential-rate': samplePotentialRate + '%', ...(samplePotential.total ? {} : {background:"#e8e2da"}) }}>
            <div className="overview-donut-center"><strong>{samplePotential.total}</strong><span>Skor tersedia</span></div>
          </div>
          <div className="overview-legend">
            <div><span><i className="legend-high" /> Prioritas tindak lanjut</span><strong>{predictions?.potential ?? "—"}</strong></div>
            <div><span><i className="legend-low" /> Skor lainnya</span><strong>{predictions?.not_potential ?? "—"}</strong></div>
          </div>
        </div>
        <div className="potential-overview-list">
          <h3>Prioritas tindak lanjut</h3>
          {potentialCustomers.map((customer) => (
            <a className="potential-preview-row" href="/potensi-pelanggan" key={customer.id}>
              <span className="preview-avatar">{customer.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}</span>
              <span className="preview-customer"><strong>{customer.name}</strong><small>{customer.reason}</small></span>
              <span className="preview-score">{customer.score}</span>
              <ChevronRight size={16} className="preview-chevron" />
            </a>
          ))}
          <p className="overview-note"><Info size={14} /> Peringkat 10% skor tertinggi dari pelanggan yang memenuhi syarat.</p>
          <p className="overview-note">Skor tersedia {predictions?.evaluated ?? '-'} dari {predictions?.total_patients ?? '-'} pelanggan. Riwayat belum cukup {predictions?.insufficient ?? '-'}, gagal {predictions?.failed ?? '-'}, belum dihitung {predictions?.not_calculated ?? '-'}.</p>
        </div>
      </div>
    </section>
  );
}

function BookingReminderCard({bookingReminders}) {
  return (
    <section className="overview-card reminder-card" aria-labelledby="reminder-title">
      <div className="overview-card-heading">
        <div><h2 id="reminder-title">Pengingat booking</h2><p>Jadwal terdekat</p></div>
        <a href="/pengingat-booking" className="overview-text-link">Lihat semua <ChevronRight size={16} /></a>
      </div>
      <div className="overview-reminder-list">
        {bookingReminders.length===0&&<p className="overview-note">Belum ada pengingat aktif.</p>}{bookingReminders.slice(0,4).map((reminder) => (
          <a className="overview-reminder-row" key={reminder.id} href={'/pengingat-booking?reminder=' + encodeURIComponent(reminder.id)}>
            <span className="overview-reminder-time"><Clock3 size={14} />{reminder.time}</span>
            <span className="overview-reminder-person"><strong>{reminder.name}</strong><small>{reminder.treatment}</small></span>
            <span className={'reminder-status' + (reminder.urgent ? ' urgent' : '')}>{reminder.status}</span>
            <ChevronRight size={17} className="preview-chevron" />
          </a>
        ))}
      </div>
    </section>
  );
}

const suggestedQuestions = [
  'Berapa booking hari ini?',
  'Bagaimana performa bisnis bulan ini dan apa yang perlu diprioritaskan?',
];

function BusinessInsightCard() {
  const [insight,setInsight]=useState(null);
  const action=useAction();
  const generate=()=>action.run(()=>request('/dashboard/insights',{method:'POST'}),setInsight);
  return <section className="overview-card" aria-labelledby="insight-title">
    <div className="overview-card-heading">
      <div><h2 id="insight-title">Insight bisnis</h2><p>Gemini · ringkasan bulan ini</p></div>
      <button type="button" className="overview-primary" disabled={action.busy} onClick={generate}><Sparkles size={16}/>{action.busy?'Menganalisis…':insight?'Perbarui':'Buat insight'}</button>
    </div>
    {!insight&&!action.busy&&<p className="overview-note">Analisis booking, kunjungan, dan prioritas pelanggan berdasarkan ringkasan data terbaru.</p>}
    {action.busy&&<p role="status" className="overview-note">Mengambil ringkasan dan menyusun rekomendasi…</p>}
    {action.error&&<p role="alert" className="live-error">{action.error}</p>}
    {insight&&<>
      <p className="business-insight-answer">{insight.answer}</p>
      <p className="overview-note">{insight.generation_provider==='gemini'?insight.generation_model:'Status: '+(insight.status==='partial_answer'?'Rekomendasi belum tersedia':'Ringkasan operasional')} · {new Date(insight.generated_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})} WIB</p>
      <p className="overview-note">Sumber: {(insight.sources||[]).map(source=>source.title).join(', ')||'Belum tersedia'}</p>
    </>}
  </section>;
}

function DashboardChatbotCard() {
  const [question, setQuestion] = useState('');
  const goToChat = (text) => {
    const cleanQuestion = text.trim();
    if (cleanQuestion) sessionStorage.setItem(pendingKey, cleanQuestion);
    window.location.href = '/chatbot-ai';
  };
  return (
    <section className="overview-card overview-ai" aria-labelledby="ai-title">
      <div className="overview-ai-heading">
        <span className="overview-ai-icon"><Sparkles size={23} strokeWidth={1.8} /></span>
        <div><h2 id="ai-title">Chatbot AI</h2><p>Gemini · Qwen RAG</p></div>
        <a href="/chatbot-ai" aria-label="Buka halaman Chatbot AI" className="overview-ai-link"><ArrowUpRight size={20} /></a>
      </div>
      <p className="overview-ai-intro">Tanyakan booking, kunjungan, dan potensi pelanggan untuk membantu keputusan operasional.</p>
      <form className="dashboard-chatbot-composer" onSubmit={(event) => { event.preventDefault(); goToChat(question); }}>
        <label className="overview-sr-only" htmlFor="dashboard-question">Tulis pertanyaan untuk chatbot</label>
        <input id="dashboard-question" type="text" value={question} maxLength={400}
          onChange={(event) => setQuestion(event.target.value)} placeholder="Ketik pertanyaan Anda…" aria-label="Tulis pertanyaan untuk chatbot" />
        <button type="submit" aria-label="Buka Chatbot AI"><Send size={19}/></button>
      </form>
      <div className="overview-ai-suggestions">
        <span>Contoh pertanyaan</span>
        {suggestedQuestions.map((prompt) => (
          <button type="button" key={prompt} onClick={() => goToChat(prompt)}>{prompt}<ArrowUpRight size={14} /></button>
        ))}
      </div>
    </section>
  );
}

function DashboardPage() {
  const [range, setRange] = useState('30 Hari Terakhir');
  const admin=getAuth()?.user.role==='admin';
  const coverage=useResource('/dashboard/coverage',null);
  const today=todayWib(),end=coverage.data?.last_date||today;
  const from=(until)=>{const first=new Date(until+'T12:00:00Z');first.setUTCDate(first.getUTCDate()-trendRanges[range]+1);return first.toISOString().slice(0,10);};
  const query=(until)=>'?date_from='+from(until)+'&date_to='+until;
  const trendData=useResource(coverage.data?'/dashboard/trend'+query(end):null,[]);
  const metrics=useResource('/dashboard/analysis'+query(today),null);
  const predictions=useResource('/predictions',null);
  const reminders=useResource(admin?'/booking-reminders/upcoming':null,[]);
  const [now]=useState(()=>Date.now());
  const bookingReminders=reminders.data.map(row=>({id:row.booking_id,name:row.patient_name,time:row.booking_time?.slice(0,5),treatment:row.service_name||'Layanan belum ditentukan',status:formatDate(row.booking_date),urgent:new Date(row.scheduled_at)-now<3600000}));
  const trend=chartData(trendData.data);

  return (
    <div className="dashboard-home-screen">
      <PageHeader />
      <div className="overview-data-heading">
        <div><ChartNoAxesCombined size={18} /><h2>Ringkasan operasional</h2></div>
        <span className="overview-demo-label"><Info size={14} /> Sumber DS · {coverage.data?.last_date?formatDate(coverage.data.last_date):"Memuat data"}</span>
      </div>
      {[coverage.error,trendData.error,metrics.error,predictions.error,reminders.error].filter(Boolean).map((error,index)=><p role="alert" key={index}>{error}</p>)}
      <SummaryCards trend={trend} range={range} metrics={metrics.data?.metrics} predictions={predictions.data} />
      <div className="overview-grid">
        <div className="overview-main-column">
          <VisitTrendCard range={range} onRangeChange={setRange} trend={trend} fromDate={from(end)} toDate={end} />
          <PotentialCard predictions={predictions.data} />
        </div>
        <div className="overview-side-column">
          <BusinessInsightCard />
          <DashboardChatbotCard />
          {admin&&<BookingReminderCard bookingReminders={bookingReminders}/>}
        </div>
      </div>
    </div>
  );
}
export default DashboardPage;
