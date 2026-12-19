import { useState } from 'react';
import { Plus,Search,FileText,UserRound } from 'lucide-react';
import { useAction,request,useResource,todayWib,formatDate,ageOf } from '../workspaceApi';
import { Header,Notice,Badge } from './LiveUI';
import SearchSelect from './SearchSelect';
import MedicalRecordForm from './MedicalRecordForm';
import MedicalRecordDetail from './MedicalRecordDetail';

const num=v=>v!==''&&v!==null&&v!==undefined&&Number.isFinite(Number(v))?Number(v):null;
function toView(record,patient) {
  const a=record.anamnesis||{},e=record.examination||{},t=record.treatments?.[0]||{},v=record.evaluation||{};
  return {id:record.id,date:formatDate(record.service_date),treatment:record.service_name||record.treatments?.map(x=>x.therapy_type).join(', ')||'—',complaint:a.main_complaint||'—',handling:t.additional_actions||t.therapy_type||'—',details:{
    fullName:patient.name,phone:patient.phone||'',address:patient.address||'',age:ageOf(patient),serviceDate:record.service_date,
    chiefComplaint:a.main_complaint||'',sinceWhen:a.complaint_duration||'',painLevel:a.pain_level??'',complaintLocation:a.complaint_location||'',associatedComplaint:a.accompanying_complaints||'',medicalHistory:a.previous_diseases||'',allergies:a.allergy_history||'',medications:a.current_medications||'',previousTherapy:a.previous_therapy_history||'',
    bloodPressure:e.systolic_pressure&&e.diastolic_pressure?e.systolic_pressure+'/'+e.diastolic_pressure:'',pulse:e.pulse_rate??'',temperature:e.temperature??'',physicalExam:e.physical_examination||'',pulseTongueExam:[e.tongue_examination,e.pulse_examination].filter(Boolean).join(' / '),diagnosis:e.working_diagnosis||e.tcm_diagnosis||'',therapies:record.treatments?.map(x=>x.therapy_type)||[],acupuncturePoints:t.acupuncture_points||'',needleCount:t.needle_count??'',therapyDuration:t.duration_minutes??'',electroacupuncture:t.electroacupuncture?'ya':'tidak',moxibustion:t.moxibustion?'ya':'tidak',additionalTreatment:t.additional_actions||'',
    responseAfterTherapy:v.patient_response||'',complaintChanges:v.complaint_changes||'',sideEffects:v.side_effects||'',nextTherapyDate:v.next_therapy_plan||'',patientEducation:v.patient_education||'',consent:record.consent?.consent_given===true,patientSignedName:record.consent?.patient_signed_name||'',practitionerSignedName:record.consent?.practitioner_signed_name||''
  }};
}
function payload(form,patientId,bookingId,serviceId) {
  const bp=String(form.bloodPressure||'').match(/^(\d+)\s*\/\s*(\d+)$/);
  return {patient_id:patientId,booking_id:bookingId||null,service_id:serviceId||null,service_date:form.serviceDate||todayWib(),
    anamnesis:{main_complaint:form.chiefComplaint,complaint_duration:form.sinceWhen,complaint_location:form.complaintLocation,pain_level:num(form.painLevel),accompanying_complaints:form.associatedComplaint,previous_diseases:form.medicalHistory,allergy_history:form.allergies,current_medications:form.medications,previous_therapy_history:form.previousTherapy},
    examination:{systolic_pressure:bp?Number(bp[1]):null,diastolic_pressure:bp?Number(bp[2]):null,pulse_rate:num(form.pulse),temperature:num(form.temperature),physical_examination:form.physicalExam,pulse_examination:form.pulseTongueExam,working_diagnosis:form.diagnosis},
    treatments:form.therapies.map(therapy=>({therapy_type:therapy,service_id:serviceId||null,acupuncture_points:form.acupuncturePoints,needle_count:num(form.needleCount),duration_minutes:num(String(form.therapyDuration||'').match(/^\d+/)?.[0]||''),electroacupuncture:form.electroacupuncture==='ya',moxibustion:form.moxibustion==='ya',additional_actions:form.additionalTreatment})),
    evaluation:{patient_response:form.responseAfterTherapy,complaint_changes:form.complaintChanges,side_effects:form.sideEffects,next_therapy_plan:form.nextTherapyDate,patient_education:form.patientEducation},
    consent:{consent_given:form.consent===true,patient_signed_name:form.patientSignedName||null,practitioner_signed_name:form.practitionerSignedName||null,signed_at:form.consent?new Date().toISOString():null}};
}
export default function LiveRecords() {
  const directory=useResource('/directory',[]),bookings=useResource('/bookings',[]),services=useResource('/services',[]);
  const params=new URLSearchParams(window.location.search);
  const [patientId,setPatientId]=useState(params.get('patient')||''),[bookingId,setBookingId]=useState(params.get('booking')||''),[serviceId,setServiceId]=useState(params.get('service')||''),[view,setView]=useState(params.get('booking')?'form':'list'),[search,setSearch]=useState(''),[record,setRecord]=useState(null),[editing,setEditing]=useState(null),[creating,setCreating]=useState(false);
  const selected=directory.data.find(p=>String(p.id)===String(patientId));
  const records=useResource(patientId?'/medical-records?patient_id='+patientId:null,[]);
  const action=useAction(),rows=Array.isArray(records.data)?records.data:records.data?.medical_records||[];
  const open=row=>action.run(()=>request('/medical-records/'+row.id),data=>{setRecord(data.medical_record||data);setView('detail');});
  const save=form=>action.run(async()=>{
    let id=patientId;
    if(creating||!id){const result=await request('/patients',{method:'POST',body:{name:form.fullName.trim(),phone:form.phone||null,address:form.address||null}});id=String(result.patient.id);setPatientId(id);setCreating(false);}
    const body=payload(form,id,bookingId,serviceId);
    let saved;
    if(editing){delete body.patient_id;delete body.booking_id;saved=await request('/medical-records/'+editing.id,{method:'PUT',body});}
    else saved=await request('/medical-records',{method:'POST',body});
    saved=saved.medical_record||saved;
    setEditing(saved);
    if(form.completeRecord){await request('/medical-records/'+saved.id+'/complete',{method:'PATCH'});if(bookingId){await request('/bookings/'+bookingId+'/attendance',{method:'PATCH',body:{attendance_status:'present'}});await request('/bookings/'+bookingId+'/status',{method:'PATCH',body:{booking_status:'completed'}});}}
    return id;
  },id=>{setPatientId(id);setView('list');setEditing(null);setCreating(false);setBookingId('');setServiceId('');directory.reload();records.reload();action.setMessage('Rekam medis berhasil disimpan.');});
  const patientRows=directory.data.filter(p=>[p.name,p.patient_code,p.phone].some(v=>String(v||'').toLowerCase().includes(search.toLowerCase())));
  const start=()=>{setEditing(null);setCreating(!selected);setView('form');action.setError('');};
  const formPatient=selected?{fullName:selected.name,phone:selected.phone||'',address:selected.address||'',age:ageOf(selected)==='—'?'':String(ageOf(selected)),serviceDate:todayWib()}: {serviceDate:todayWib()};
  return <div className="live-screen"><Header title="Rekam Medis" description="Catatan keluhan, penanganan, dan riwayat kunjungan pasien."/><Notice error={directory.error||records.error||action.error} message={action.message}/>
    {view==='detail'&&record&&selected?<MedicalRecordDetail patient={selected} visit={toView(record,selected)} onBack={()=>setView('list')} onEdit={record.record_status==='draft'?()=>{setEditing(record);setBookingId(record.booking_id||'');setServiceId(record.service_id||'');setCreating(false);setView('form');}:undefined}/>:view==='form'?<>
    <section className="live-card"><div className="live-form-grid">
      <SearchSelect label="Pasien" value={creating?'':patientId} disabled={!!editing||action.busy} emptyLabel="Pasien baru" placeholder="Cari nama, nomor RM, atau nomor HP" options={directory.data.map(p=>({value:p.id,label:p.name+' · '+p.patient_code,search:p.phone,detail:p.phone}))} onChange={value=>{setPatientId(value);setCreating(!value);setBookingId('');setServiceId('');}}/>
      <SearchSelect label="Booking terkait (opsional)" value={bookingId} disabled={!!editing||action.busy} emptyLabel="Kunjungan langsung" placeholder="Cari kode atau tanggal booking" options={bookings.data.filter(b=>String(b.patient_id)===String(patientId)).map(b=>({value:b.id,label:b.booking_code+' · '+formatDate(b.booking_date)}))} onChange={value=>{setBookingId(value);const booking=bookings.data.find(b=>String(b.id)===value);if(booking)setServiceId(booking.service_id||'');}}/>
      <SearchSelect label="Layanan" value={serviceId} onChange={setServiceId} disabled={action.busy} placeholder="Cari jenis layanan" options={services.data.map(s=>({value:s.id,label:s.service_name}))}/>
    </div></section>
    <MedicalRecordForm key={String(patientId)+'-'+String(selected?.id||'loading')+'-'+String(editing?.id||'new')} initialData={editing&&selected?toView(editing,selected).details:formPatient} onCancel={()=>setView('list')} onSave={save} busy={action.busy}/>
    </>:<section className="live-record-grid"><div className="live-card"><div className="live-card-heading"><h2>Data Pelanggan</h2><button className="live-primary" onClick={()=>{setPatientId('');setCreating(true);setEditing(null);setView('form');}}><Plus size={16}/> Pasien baru</button></div><div className="live-filters"><label><Search size={17}/><input placeholder="Cari nama atau nomor RM" aria-label="Cari pasien" value={search} onChange={e=>setSearch(e.target.value)}/></label></div><div className="live-patient-list">{patientRows.map(p=><button className={String(p.id)===String(patientId)?'selected':''} key={p.id} onClick={()=>setPatientId(String(p.id))}><UserRound size={22}/><span><strong>{p.name}</strong><small>{p.patient_code}</small></span></button>)}</div></div><div className="live-card"><div className="live-card-heading"><div><h2>{selected?.name||'Pilih pelanggan'}</h2><small>{selected?.patient_code||'Riwayat klinis'}</small></div>{selected&&<button className="live-primary" onClick={start}><Plus size={17}/> Catat Rekam Medis</button>}</div>{selected?<div className="live-history">{rows.map(row=><button key={row.id} onClick={()=>open(row)}><FileText size={20}/><span><strong>{formatDate(row.service_date)}</strong><small>{row.service_name||'Riwayat kunjungan'}</small></span><Badge tone={row.record_status==='completed'?'green':'neutral'}>{row.record_status==='completed'?'Selesai':'Draf'}</Badge></button>)}{!rows.length&&<div className="live-empty">Belum ada riwayat.</div>}</div>:<div className="live-empty">Pilih pelanggan untuk membaca riwayat rekam medis.</div>}</div></section>}
  </div>;
}
