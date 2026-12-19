import { useState } from 'react';
import { Search } from 'lucide-react';
import { useAction, request, useResource, todayWib, formatDate } from '../workspaceApi';
import { Header, Notice, Pagination, Badge, Field, Back } from './LiveUI';

const score = row => row.return_probability == null ? '—' : (row.return_probability * 100).toFixed(2) + '%';
const statuses = { scored: 'Skor tersedia', insufficient: 'Riwayat belum cukup', failed: 'Gagal dihitung', not_calculated: 'Belum dihitung' };
const actual = row => row.score_status !== 'scored' ? '—' : row.evaluation_status === 'evaluated' ? (row.actual_return ? 'Kembali' : 'Tidak kembali') : 'Menunggu evaluasi';

export default function LivePotential() {
  const [date, setDate] = useState(''), [query, setQuery] = useState(''), [segment, setSegment] = useState('all');
  const [page, setPage] = useState(1), [detailId, setDetailId] = useState(null), [observation, setObservation] = useState(null);
  const result = useResource(date ? '/predictions?reference_date=' + date : '/predictions', null);
  const action = useAction();
  const data = result.data && (!date || result.data.reference_date === date) ? result.data : null;
  const reference = date || data?.reference_date || todayWib();
  const detail = data?.patients.find(row => row.id === detailId);
  const rows = (data?.patients || []).filter(row => segment === 'all' ||
    (segment === 'potential' && row.potential_customer) || (segment === 'stale' && row.is_stale) || row.score_status === segment)
    .filter(row => [row.name, row.patient_code].some(value => String(value || '').toLowerCase().includes(query.toLowerCase())));
  const visiblePage = Math.min(page, Math.max(1, Math.ceil(rows.length / 10)));
  const changeDate = value => {
    if (!value) return;
    setDate(value); setDetailId(null); setPage(1); setObservation(null); action.setMessage(''); action.setError('');
  };
  const run = () => action.run(() => request('/predictions/run', { method: 'POST', body: { reference_date: reference } }), value => {
    result.setData(value); setObservation(null); setDetailId(null);
    action.setMessage(value.failed ? `Prediksi selesai. ${value.failed} skor gagal dihitung dan perlu dicoba kembali.` : 'Prediksi berhasil diperbarui.');
  });
  const observed = observation && observation.runId === data?.run_id ? observation.date : data?.observed_through || data?.reference_date;
  const canEvaluate = data?.run_id && data.evaluated > 0 && observed && data.observation_end && observed >= reference && observed <= data.observation_end;
  const evaluate = () => action.run(() => request('/predictions/evaluate', { method: 'POST', body: { run_id: String(data.run_id), observed_through: observed } }), value => {
    result.setData(value); setObservation(null); action.setMessage('Hasil kunjungan aktual diperbarui.');
  });

  return <div className="live-screen">
    <Header title="Potensi Pelanggan" description="Peringkat kunjungan ulang 30 hari berdasarkan riwayat kunjungan." />
    <Notice error={result.error || action.error} message={action.message} />
    <div className="live-card">
      <div className="live-potential-toolbar">
        <Field name="Tanggal acuan"><input type="date" max={todayWib()} value={reference} disabled={action.busy} onChange={e => changeDate(e.target.value)} /></Field>
        <button className="live-primary" onClick={run} disabled={action.busy || !data}>{action.busy ? 'Memproses…' : 'Perbarui prediksi'}</button>
        {data?.newer_data_available && <button className="live-secondary" disabled={action.busy} onClick={() => changeDate(data.latest_data_date)}>Pilih tanggal data terbaru</button>}
      </div>
      <p className="live-muted">Model {data?.model_version || 'belum dijalankan'} · Periode target {formatDate(data?.target_start_date)} – {formatDate(data?.target_end_date)}</p>
      {data?.generated_at && <p className="live-muted">Dihitung {new Date(data.generated_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB · Hasil #{data.run_id}</p>}
      {data?.needs_refresh && <p className="prediction-warning">{data.run_id ? `Perlu perbarui prediksi. ${data.changed_patients} pelanggan mengalami perubahan riwayat atau penambahan data pada tanggal acuan.` : 'Prediksi belum dijalankan untuk tanggal ini.'} {data.newer_data_available && `Data lebih baru tersedia hingga ${formatDate(data.latest_data_date)}.`} {data.forecast_expired && 'Periode target sudah berakhir. Pilih tanggal acuan baru untuk tindak lanjut saat ini.'}</p>}
    </div>
    <div className="live-kpis">
      <div><span>Skor tersedia</span><strong>{data?.evaluated ?? '—'}</strong><small>Dari {data?.total_patients ?? '—'} pelanggan</small></div>
      <div><span>Prioritas tindak lanjut</span><strong>{data?.potential ?? '—'}</strong><small>10% skor tertinggi · {data?.not_potential ?? '—'} skor lainnya</small></div>
      <div><span>Riwayat belum cukup</span><strong>{data?.insufficient ?? '—'}</strong><small>Minimal 3 tanggal kunjungan</small></div>
    </div>
    <section className="live-card">
      <div className="live-card-heading"><h2>Evaluasi kunjungan aktual</h2><small>{data?.observed_through ? `Dikonfirmasi hingga ${formatDate(data.observed_through)}` : 'Belum dikonfirmasi'}</small></div>
      <div className="live-kpis">
        <div><span>Kembali</span><strong>{data?.evaluation_returned ?? '—'}</strong></div>
        <div><span>Tidak kembali</span><strong>{data?.evaluation_not_returned ?? '—'}</strong></div>
        <div><span>Menunggu evaluasi</span><strong>{data?.evaluation_pending ?? '—'}</strong></div>
      </div>
      <div className="live-potential-toolbar">
        <Field name="Data terkonfirmasi lengkap hingga"><input type="date" min={data?.observed_through || reference} max={data?.observation_end || reference} value={observed || ''} disabled={!data?.run_id || action.busy} onChange={e => setObservation({ runId: data.run_id, date: e.target.value })} /></Field>
        <button className="live-secondary" disabled={!canEvaluate || action.busy} onClick={evaluate}>Evaluasi aktual</button>
      </div>
      <p className="live-muted">Catatan kunjungan tersedia hingga {formatDate(data?.observation_end)}. Konfirmasikan kelengkapan data sebelum evaluasi. Pelanggan yang belum kembali tetap menunggu sampai periode 30 hari berakhir.</p>
      {!!data?.priority_evaluated && <p className="live-muted">Prioritas yang kembali: {data.priority_returned} dari {data.priority_evaluated} pelanggan yang hasil aktualnya diketahui.</p>}
    </section>
    {detail ? <section className="live-card"><div className="live-card-heading"><Back onClick={() => setDetailId(null)} /><h2>{detail.name}</h2></div>
      <dl className="live-detail-grid">{[['Nomor RM', detail.patient_code], ['Skor model', score(detail)], ['Status skor', statuses[detail.score_status]], ['Jumlah tanggal kunjungan', detail.distinct_visit_count], ['Kunjungan terakhir', formatDate(detail.last_visit)], ['Hari sejak kunjungan', detail.days_since_last_visit], ['Median interval (hari)', detail.median_visit_interval_days], ['Hasil aktual', actual(detail)], ['Alasan', detail.prediction_reason || '—']].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? '—'}</dd></div>)}</dl>
      {detail.is_stale && <p className="prediction-warning">Riwayat pada tanggal acuan berubah. Perbarui prediksi.</p>}
    </section> : <section className="live-card">
      <div className="live-card-heading"><h2>Daftar pelanggan</h2><small>{data?.evaluated ?? '—'} skor tersedia · {data?.failed ?? '—'} gagal · {data?.not_calculated ?? '—'} belum dihitung</small></div>
      <div className="live-filters"><label><Search size={17} /><input aria-label="Cari pelanggan potensial" placeholder="Cari pelanggan" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} /></label>
        <select aria-label="Filter potensi" value={segment} onChange={e => { setSegment(e.target.value); setPage(1); }}><option value="all">Semua pelanggan</option><option value="potential">Prioritas tindak lanjut</option>{Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}<option value="stale">Riwayat berubah</option></select></div>
      <div className="live-table-wrap"><table className="live-table"><thead><tr><th>Nama</th><th>Skor</th><th>Riwayat</th><th>Status</th><th>Hasil aktual</th><th>Aksi</th></tr></thead><tbody>{rows.slice((visiblePage - 1) * 10, visiblePage * 10).map(row => <tr key={row.id}>
        <td><strong>{row.name}</strong><small>{row.patient_code}</small></td><td>{score(row)}</td><td>{row.distinct_visit_count ?? '—'} tanggal</td><td><Badge tone={row.potential_customer ? 'green' : 'neutral'}>{row.potential_customer ? 'Prioritas' : statuses[row.score_status]}</Badge>{row.is_stale && <small>Riwayat berubah</small>}</td><td>{actual(row)}</td><td><button className="live-action" onClick={() => setDetailId(row.id)}>Detail</button></td>
      </tr>)}</tbody></table>{!rows.length && <div className="live-empty">{data ? 'Tidak ada pelanggan sesuai filter.' : 'Memuat hasil untuk tanggal acuan…'}</div>}</div>
      <Pagination count={rows.length} page={visiblePage} setPage={setPage} /><p className="live-muted">Skor digunakan untuk peringkat tindak lanjut.{data?.is_simulated && ' Model dilatih menggunakan data simulasi.'}</p>
    </section>}
  </div>;
}
