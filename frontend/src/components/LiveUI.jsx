import { Bell, CircleUserRound, ChevronLeft, ChevronRight, ArrowLeft, Save } from 'lucide-react';
import { getAuth } from '../chatApi';
import '../styles/LiveWorkspace.css';

export function Header({title,description}) {
  return <header className="page-header"><div><h1>{title}</h1><p>{description}</p></div><div className="page-header-actions">{getAuth()?.user.role==='admin'&&<a className="header-icon" href="/pengingat-booking" aria-label="Notifikasi"><Bell size={19}/></a>}<a className="header-icon" href="/pengaturan" aria-label="Profil"><CircleUserRound size={21}/></a></div></header>;
}
export function Notice({error,message}) { return error?<p className="live-error" role="alert">{error}</p>:message?<p className="live-success" role="status">{message}</p>:null; }
export function Pagination({count,page,setPage,size=10}) {
  return <div className="live-pagination"><span>{count?(page-1)*size+1:0}–{Math.min(page*size,count)} dari {count}</span><button disabled={page<=1} onClick={()=>setPage(page-1)} aria-label="Halaman sebelumnya"><ChevronLeft size={16}/></button><button disabled={page*size>=count} onClick={()=>setPage(page+1)} aria-label="Halaman berikutnya"><ChevronRight size={16}/></button></div>;
}
export function Badge({children,tone='neutral'}) { return <span className={'live-badge '+tone}>{children}</span>; }
export function Field({name,children}) { return <label className="live-field"><span>{name}</span>{children}</label>; }
export function Back({onClick}) { return <button type="button" className="live-secondary" onClick={onClick}><ArrowLeft size={16}/> Kembali</button>; }
export function SaveButton({busy,children}) { return <button type="submit" disabled={busy} className="live-primary"><Save size={16}/>{busy?'Menyimpan…':children}</button>; }
