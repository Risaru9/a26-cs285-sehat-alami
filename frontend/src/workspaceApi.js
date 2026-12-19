import { useEffect, useState } from 'react';
import { apiRequest, getAuth } from './chatApi';

export const request = (path, options = {}) => apiRequest(path, { token: getAuth()?.accessToken, ...options });
export function useResource(path, fallback) {
  const [data, setData] = useState(fallback);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!path) return;
    let active = true;
    request(path).then(value => { if (active) { setData(value); setError(''); } })
      .catch(error => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [path, revision]);
  return { data, error, setData, reload: () => setRevision(value => value + 1) };
}
export const todayWib = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const formatDate = value => value ? new Intl.DateTimeFormat('id-ID',{day:'2-digit',month:'short',year:'numeric',timeZone:'Asia/Jakarta'}).format(new Date(value.slice(0,10)+'T00:00:00+07:00')) : '—';
export const ageOf = p => p.birth_date ? Number(todayWib().slice(0,4))-Number(p.birth_date.slice(0,4))-(todayWib().slice(5)<p.birth_date.slice(5)?1:0) : p.source_age??'—';
export const bookingLabel={scheduled:'Terjadwal',cancelled:'Dibatalkan',completed:'Selesai'};
export const attendanceLabel={pending:'Menunggu',present:'Hadir',absent:'Tidak hadir'};

export function useAction() {
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  const run=async(fn,success)=>{ if(busy)return;setBusy(true);setError('');setMessage('');try{const result=await fn();success?.(result);}catch(error){setError(error.message);}finally{setBusy(false);} };
  return {busy,error,message,run,setMessage,setError};
}
