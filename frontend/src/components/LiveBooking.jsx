import { useState } from 'react';
import { Plus, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAction,request,useResource,todayWib,formatDate,bookingLabel,attendanceLabel } from '../workspaceApi';
import { Header,Notice,Pagination,Badge,Field,Back,SaveButton } from './LiveUI';
import SearchSelect from './SearchSelect';

function BookingCalendar({bookings,date,onChange}) {
  const [month,setMonth]=useState(()=>new Date(todayWib().slice(0,7)+'-01T12:00:00Z'));
  const days=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0)).getUTCDate();
  const offset=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth(),1)).getUTCDay();
  const prefix=month.toISOString().slice(0,7);
  const change=amount=>setMonth(new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+amount,1,12)));
  return <section className="live-card live-calendar"><div className="live-card-heading"><h2>Kalender booking</h2><button className="live-action" onClick={()=>onChange('')}>Semua tanggal</button></div>
    <div className="live-calendar-nav"><button className="live-action" aria-label="Bulan sebelumnya" onClick={()=>change(-1)}><ChevronLeft size={16}/></button><strong>{new Intl.DateTimeFormat('id-ID',{month:'long',year:'numeric',timeZone:'UTC'}).format(month)}</strong><button className="live-action" aria-label="Bulan berikutnya" onClick={()=>change(1)}><ChevronRight size={16}/></button></div>
    <div className="live-calendar-days">{['Min','Sen','Sel','Rab','Kam','Jum','Sab'].map(day=><span key={day}>{day}</span>)}{Array.from({length:offset},(_,index)=><i key={'empty'+index}/>)}{Array.from({length:days},(_,index)=>{const key=prefix+'-'+String(index+1).padStart(2,'0'),count=bookings.filter(b=>b.booking_date===key&&b.booking_status!=='cancelled').length;return <button key={key} className={date===key?'selected':''} aria-pressed={date===key} aria-label={formatDate(key)+', '+count+' booking'} onClick={()=>onChange(key)}>{index+1}{count>0&&<i/>}</button>;})}</div>
    <small className="live-muted">Pilih tanggal untuk melihat jadwal booking.</small>
  </section>;
}
export default function LiveBooking({remindersOnly=false}) {
  const directory=useResource('/directory',[]),services=useResource('/services',[]),bookings=useResource('/bookings',[]),reminders=useResource(remindersOnly?'/booking-reminders/upcoming':null,[]);
  const [selected,setSelected]=useState(null),[draft,setDraft]=useState(null),[search,setSearch]=useState(''),[filter,setFilter]=useState(''),[date,setDate]=useState(''),[page,setPage]=useState(1);
  const [newPatient,setNewPatient]=useState(null);
  const action=useAction();
  const open=row=>{setSelected(row);setNewPatient(null);setDraft({patient_id:String(row?.patient_id||''),service_id:String(row?.service_id||''),booking_date:row?.booking_date||date||todayWib(),booking_time:row?.booking_time?.slice(0,5)||'09:00',booking_source:row?.booking_source||'whatsapp',complaint:row?.complaint||'',booking_status:row?.booking_status||'scheduled',attendance_status:row?.attendance_status||'pending'});action.setError('');action.setMessage('');};
  const reload=()=>{bookings.reload();reminders.reload();};
  const addPatient=()=>{
    if(!newPatient?.name.trim()){action.setError('Nama pelanggan wajib diisi.');return;}
    action.run(()=>request('/patients',{method:'POST',body:{name:newPatient.name.trim(),phone:newPatient.phone.trim()||null}}),result=>{
      directory.setData(current=>[result.patient,...current.filter(patient=>String(patient.id)!==String(result.patient.id))]);
      setDraft(current=>({...current,patient_id:String(result.patient.id)}));
      setNewPatient(null);
      action.setMessage('Pelanggan berhasil ditambahkan. Lanjutkan mengisi booking.');
      directory.reload();
    });
  };
  const save=e=>{e.preventDefault();
    if(newPatient){action.setError('Simpan data pelanggan baru terlebih dahulu.');return;}
    if(!draft.patient_id){action.setError('Pilih atau tambahkan pelanggan sebelum menyimpan booking.');return;}
    action.run(async()=>{
    const {patient_id,service_id,booking_date,booking_time,booking_source,complaint,booking_status,attendance_status}=draft;
    const body={service_id:service_id||null,booking_date,booking_time,booking_source,complaint};
    if(selected){if(selected.booking_status==='scheduled')await request('/bookings/'+selected.id,{method:'PUT',body});}
    const id=selected?.id??(await request('/bookings',{method:'POST',body:{...body,patient_id}})).id;
    if(booking_status!==(selected?.booking_status||'scheduled'))await request('/bookings/'+id+'/status',{method:'PATCH',body:{booking_status}});
    if(attendance_status!==(selected?.attendance_status||'pending'))await request('/bookings/'+id+'/attendance',{method:'PATCH',body:{attendance_status}});
  },()=>{setDraft(null);reload();action.setMessage('Booking berhasil disimpan.');});};
  const cancel=row=>{if(window.confirm('Batalkan booking '+row.patient_name+'?'))action.run(()=>request('/bookings/'+row.id+'/status',{method:'PATCH',body:{booking_status:'cancelled'}}),()=>{reload();action.setMessage('Booking dibatalkan.');});};
  const source=remindersOnly?reminders.data.map(row=>({...row,id:row.booking_id})):bookings.data;
  const rows=source.filter(row=>(!filter||row.booking_status===filter)&&(!date||row.booking_date===date)&&[row.patient_name,row.service_name,row.booking_code].some(value=>String(value||'').toLowerCase().includes(search.toLowerCase())));
  const visiblePage=Math.min(page,Math.max(1,Math.ceil(rows.length/10)));
  const field=(key,value)=>setDraft({...draft,[key]:value});
  const detail=row=>action.run(()=>request('/bookings/'+row.id),open);
  return <div className="live-screen"><Header title={remindersOnly?'Pengingat Booking':'Booking'} description={remindersOnly?'Pengingat 30 menit sebelum jadwal · 24 jam ke depan':'Kelola jadwal reservasi dan kehadiran pelanggan.'}/><Notice error={action.error||bookings.error||directory.error||services.error||reminders.error} message={action.message}/>
    {draft?<section className="live-card"><div className="live-card-heading"><Back onClick={()=>{if(!action.busy)setDraft(null);}}/><h2>{selected?'Detail Booking':'Tambah Booking'}</h2></div><form onSubmit={save}><div className="live-form-grid">
      <div className="live-field">
        <SearchSelect label="Pelanggan" value={draft.patient_id} onChange={value=>{field('patient_id',value);setNewPatient(null);}} disabled={!!selected||action.busy} required placeholder="Cari nama, nomor RM, atau nomor HP" options={directory.data.map(p=>({value:p.id,label:p.name+' · '+p.patient_code,search:p.phone,detail:p.phone}))}/>
        {!selected&&!newPatient&&<button type="button" className="live-secondary live-patient-add" onClick={()=>setNewPatient({name:'',phone:''})}><Plus size={15}/> Tambah pelanggan baru</button>}
      </div>
      <SearchSelect label="Jenis layanan" value={draft.service_id} onChange={value=>field('service_id',value)} disabled={selected&&selected.booking_status!=='scheduled'} placeholder="Cari jenis layanan" options={services.data.map(s=>({value:s.id,label:s.service_name}))}/>
      {newPatient&&<section className="live-quick-patient" aria-label="Tambah pelanggan baru" onKeyDown={event=>{if(event.key==='Enter'&&event.target.tagName==='INPUT'){event.preventDefault();addPatient();}}}>
        <h3>Daftarkan pelanggan baru</h3>
        <p className="live-muted">Cukup isi identitas awal. Data lainnya dapat dilengkapi di menu Data Pelanggan.</p>
        <div className="live-form-grid">
          <Field name="Nama lengkap"><input value={newPatient.name} maxLength={100} onChange={e=>setNewPatient({...newPatient,name:e.target.value})}/></Field>
          <Field name="Nomor HP (opsional)"><input type="tel" value={newPatient.phone} maxLength={20} onChange={e=>setNewPatient({...newPatient,phone:e.target.value})}/></Field>
        </div>
        <div className="live-footer"><button type="button" className="live-secondary" disabled={action.busy} onClick={()=>setNewPatient(null)}>Batal</button><button type="button" className="live-primary" disabled={action.busy||!newPatient.name.trim()} onClick={addPatient}>{action.busy?'Menyimpan…':'Simpan dan pilih pelanggan'}</button></div>
      </section>}
      <Field name="Tanggal booking"><input type="date" value={draft.booking_date} required disabled={selected&&selected.booking_status!=='scheduled'} onChange={e=>field('booking_date',e.target.value)}/></Field>
      <Field name="Jam booking"><input type="time" value={draft.booking_time} required disabled={selected&&selected.booking_status!=='scheduled'} onChange={e=>field('booking_time',e.target.value)}/></Field>
      <Field name="Sumber booking"><select value={draft.booking_source} disabled={selected&&selected.booking_status!=='scheduled'} onChange={e=>field('booking_source',e.target.value)}><option value="whatsapp">WhatsApp</option><option value="direct">Datang langsung</option></select></Field>
      <Field name="Status booking"><select value={draft.booking_status} onChange={e=>field('booking_status',e.target.value)}>{Object.entries(bookingLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></Field>
      <Field name="Kehadiran"><select value={draft.attendance_status} onChange={e=>field('attendance_status',e.target.value)}>{Object.entries(attendanceLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></Field>
      <Field name="Keluhan singkat"><textarea maxLength={2000} value={draft.complaint} disabled={selected&&selected.booking_status!=='scheduled'} onChange={e=>field('complaint',e.target.value)}/></Field>
    </div><div className="live-footer"><button type="button" className="live-secondary" disabled={action.busy} onClick={()=>setDraft(null)}>Batal</button><SaveButton busy={action.busy}>Simpan booking</SaveButton></div></form></section>:
    <><div className="live-kpis"><div><span>Booking terjadwal</span><strong>{bookings.data.filter(x=>x.booking_status==='scheduled').length}</strong></div><div><span>Menunggu kehadiran</span><strong>{bookings.data.filter(x=>x.booking_status==='scheduled'&&x.attendance_status==='pending').length}</strong></div><div><span>{remindersOnly?'Pengingat aktif':'Booking selesai'}</span><strong>{remindersOnly?reminders.data.length:bookings.data.filter(x=>x.booking_status==='completed').length}</strong></div></div>
    <div className={remindersOnly?"":"live-booking-split"}>{!remindersOnly&&<BookingCalendar bookings={bookings.data} date={date} onChange={value=>{setDate(value);setPage(1);}}/>}<section className="live-card"><div className="live-card-heading"><h2>{remindersOnly?'Booking terdekat':'Daftar Booking'}</h2>{!remindersOnly&&<button className="live-primary" onClick={()=>open(null)}><Plus size={18}/> Tambah Booking</button>}</div><div className="live-filters"><label><Search size={17}/><input aria-label="Cari booking" placeholder="Cari pelanggan atau layanan" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/></label><input aria-label="Filter tanggal booking" type="date" value={date} onChange={e=>{setDate(e.target.value);setPage(1);}}/><select aria-label="Filter status" value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}}><option value="">Semua status</option>{Object.entries(bookingLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
    <div className="live-table-wrap"><table className="live-table"><thead><tr><th>Pelanggan</th><th>Jadwal</th><th>Layanan</th><th>Status</th><th>Kehadiran</th><th>Aksi</th></tr></thead><tbody>{rows.slice((visiblePage-1)*10,visiblePage*10).map(row=><tr key={row.id}><td><strong>{row.patient_name}</strong><small>{row.booking_code}</small></td><td>{formatDate(row.booking_date)}<small>{row.booking_time?.slice(0,5)} WIB</small></td><td>{row.service_name||'—'}</td><td><Badge tone={row.booking_status==='completed'?'green':'neutral'}>{bookingLabel[row.booking_status]}</Badge></td><td>{attendanceLabel[row.attendance_status]}</td><td><div className="live-actions"><button className="live-action" onClick={()=>detail(row)}>Detail</button>{row.booking_status==='scheduled'&&!remindersOnly&&<><button className="live-action" onClick={()=>cancel(row)}>Batalkan</button><a className="live-action" href={'/rekam-medis?patient='+row.patient_id+'&booking='+row.id+'&service='+(row.service_id||'')}>Rekam medis</a></>}</div></td></tr>)}</tbody></table>{!rows.length&&<div className="live-empty">{remindersOnly?'Belum ada pengingat dalam 24 jam ke depan.':'Belum ada booking yang sesuai.'}</div>}</div><Pagination count={rows.length} page={visiblePage} setPage={setPage}/></section></div></>}
  </div>;
}
