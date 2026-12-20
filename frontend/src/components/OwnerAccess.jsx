import {useState} from 'react';
import {ShieldCheck} from 'lucide-react';
import {request,useResource,useAction} from '../workspaceApi';
import {Notice,Field,Badge} from './LiveUI';

const statuses={pending:'Aktif',used:'Terpakai',revoked:'Dibatalkan',expired:'Kedaluwarsa'};
const timestamp=value=>new Date(value).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB';

export default function OwnerAccess(){
  const result=useResource('/admin-access',null);
  const action=useAction();
  const [invitation,setInvitation]=useState(null);
  const [copied,setCopied]=useState(false);
  const create=event=>{
    event.preventDefault();
    const form=event.currentTarget;
    const fields=new FormData(form);
    setInvitation(null);setCopied(false);
    action.run(()=>request('/admin-access/invitations',{method:'POST',body:{username:fields.get('username'),email:fields.get('email')}}),value=>{
      setInvitation(value);form.reset();result.reload();action.setMessage('Undangan berhasil dibuat. Simpan dan kirim kode kepada calon Admin melalui jalur pribadi.');
    });
  };
  const revoke=id=>action.run(()=>request('/admin-access/invitations/'+id,{method:'DELETE'}),()=>{
    if(invitation?.id===id)setInvitation(null);
    result.reload();action.setMessage('Undangan dibatalkan.');
  });
  const setActive=(id,isActive)=>{
    if(!isActive&&!window.confirm('Nonaktifkan akun Admin ini? Semua sesi aktifnya akan berakhir.'))return;
    action.run(()=>request('/admin-access/users/'+id,{method:'PATCH',body:{is_active:isActive}}),()=>{
      result.reload();action.setMessage(isActive?'Akun Admin diaktifkan kembali.':'Akun Admin dinonaktifkan dan semua sesinya berakhir.');
    });
  };
  const copy=async()=>{
    const text=`Undangan Admin Sehat Alami\nUsername: ${invitation.username}\nEmail: ${invitation.email}\nKode: ${invitation.code}\nBerlaku hingga: ${timestamp(invitation.expires_at)}\nAktivasi: ${window.location.origin}/register`;
    try{await navigator.clipboard.writeText(text);setCopied(true);}catch{action.setError('Salin kode dan informasi undangan secara manual.');}
  };
  return <section className="live-card owner-access" aria-labelledby="owner-access-title">
    <div className="account-panel-heading"><div className="account-panel-icon"><ShieldCheck size={20}/></div><div><h2 id="owner-access-title">Kelola akses Admin</h2><p>Undang petugas yang berwenang. Kode berlaku 24 jam dan hanya bisa dipakai sekali.</p></div></div>
    <Notice error={result.error||action.error} message={action.message}/>
    <form className="live-form-grid" onSubmit={create}>
      <Field name="Username calon Admin"><input name="username" required minLength={3} maxLength={50} pattern="[A-Za-z0-9]+" placeholder="Username"/></Field>
      <Field name="Email calon Admin"><input name="email" type="email" required maxLength={120} placeholder="Email"/></Field>
      <button className="live-primary" disabled={action.busy} type="submit">Buat undangan</button>
    </form>
    {invitation&&<div className="owner-invite-code">
      <p><strong>Undangan untuk {invitation.username}</strong> ({invitation.email})</p>
      <Field name="Kode undangan (ditampilkan sekali)"><input readOnly value={invitation.code} onFocus={event=>event.target.select()}/></Field>
      <p className="live-muted">Berlaku hingga {timestamp(invitation.expires_at)}. Bagikan secara pribadi bersama alamat aktivasi.</p>
      <button className="live-primary" type="button" onClick={copy}>{copied?'Tersalin':'Salin undangan'}</button>
      <button className="live-secondary" type="button" onClick={()=>setInvitation(null)}>Sembunyikan kode</button>
    </div>}
    <h3>Riwayat undangan</h3>
    <div className="live-table-wrap"><table className="live-table"><thead><tr><th>Username / email</th><th>Berlaku hingga</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
      {(result.data?.invitations||[]).map(row=><tr key={row.id}><td>{row.username}<small>{row.email}</small></td><td>{timestamp(row.expires_at)}</td><td><Badge tone={row.status==='pending'?'green':'neutral'}>{statuses[row.status]}</Badge></td><td>{row.status==='pending'&&<button type="button" className="live-action" disabled={action.busy} onClick={()=>revoke(row.id)}>Batalkan</button>}</td></tr>)}
    </tbody></table>{!result.data?.invitations.length&&<p className="live-muted">Belum ada undangan.</p>}</div>
    <h3>Akun Admin</h3>
    <p className="live-muted">Nonaktifkan akses petugas yang sudah tidak bertugas. Semua sesi aktifnya akan berakhir.</p>
    <div className="live-table-wrap"><table className="live-table"><thead><tr><th>Nama / username</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{(result.data?.admins||[]).map(row=><tr key={row.id}><td>{row.name}<small>{row.username}</small></td><td><Badge tone={row.is_active?'green':'neutral'}>{row.is_active?'Aktif':'Nonaktif'}</Badge></td><td><button className="live-action" disabled={action.busy} type="button" onClick={()=>setActive(row.id,!row.is_active)}>{row.is_active?'Nonaktifkan':'Aktifkan'}</button></td></tr>)}</tbody></table></div>
  </section>;
}
