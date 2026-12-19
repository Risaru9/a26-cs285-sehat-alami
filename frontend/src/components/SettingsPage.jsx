import { useEffect,useRef, useState } from 'react';
import {
  Bell, CalendarClock, Camera, Check, CheckCircle2, CircleUserRound, Info,
  LogOut, Save, ShieldCheck, UserRound, Settings2, X,
} from 'lucide-react';
import { request } from '../workspaceApi';
import { clearAuth,getAuth, logout } from '../chatApi';
import { accountInitials, readPreferences, savePreferences } from '../accountPreferences';
import '../styles/SettingsPage.css';
import OwnerAccess from './OwnerAccess';

const avatarTypes = ['image/jpeg', 'image/png', 'image/webp'];
const avatarLimit = 1024 * 1024;

function PasswordSettings(){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const submit=async event=>{
    event.preventDefault();
    const fields=new FormData(event.currentTarget);
    const current=String(fields.get('currentPassword')),next=String(fields.get('newPassword'));
    if(next!==fields.get('confirmPassword')){setError('Konfirmasi password baru tidak sama.');return;}
    if([...next].length<15||new TextEncoder().encode(next).length>72){setError('Password minimal 15 karakter dan maksimal 72 byte UTF-8.');return;}
    setBusy(true);setError('');
    try{await request('/auth/change-password',{method:'POST',body:{current_password:current,new_password:next}});clearAuth();window.location.href='/login?password_changed=1';}
    catch(error){setError(error.message);}finally{setBusy(false);}
  };
  return <section className="settings-card account-panel owner-access" aria-labelledby="password-settings-title">
    <div className="account-panel-heading"><div className="account-panel-icon"><ShieldCheck size={20}/></div><div><h2 id="password-settings-title">Keamanan akun</h2><p>Setelah password diubah, seluruh sesi akun akan berakhir dan Anda perlu masuk kembali.</p></div></div>
    <form onSubmit={submit} className="account-field-grid">
      <label className="settings-field"><span>Password saat ini</span><input name="currentPassword" type="password" autoComplete="current-password" required maxLength={72}/></label>
      <label className="settings-field"><span>Password baru</span><input name="newPassword" type="password" autoComplete="new-password" required minLength={15} maxLength={72}/></label>
      <label className="settings-field"><span>Konfirmasi password baru</span><input name="confirmPassword" type="password" autoComplete="new-password" required minLength={15} maxLength={72}/></label>
      <div><button className="settings-save" disabled={busy} type="submit">{busy?'Memproses…':'Ubah password'}</button></div>
      {error&&<p className="account-notice error" role="alert">{error}</p>}
    </form>
  </section>;
}

function SettingsPage() {
  const auth = getAuth();
  const [savedSettings, setSavedSettings] = useState(readPreferences);
  const [settings, setSettings] = useState(readPreferences);
  const [notice, setNotice] = useState(null);
  const photoInputRef = useRef(null);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    let active=true;
    request('/profile').then(profile=>{
      if(!active)return;
      const value={fullName:profile.name,email:profile.profile_email||'',phone:profile.profile_phone||'',timezone:profile.timezone||'WIB',notifications:profile.notifications,photo:profile.avatar_data||''};
      setSavedSettings(value);setSettings(value);savePreferences(value);
    }).catch(error=>{if(active)setNotice({type:'error',text:error.message});});
    return()=>{active=false;};
  },[]);

  const dirty = JSON.stringify(settings) !== JSON.stringify(savedSettings);
  const role = auth?.user?.role === 'owner' ? 'Owner' : 'Admin';

  const updateSetting = (event) => {
    const { name, value, checked, type } = event.target;
    setSettings((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    setNotice(null);
  };

  const choosePhoto = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!avatarTypes.includes(file.type) || file.size > avatarLimit) {
      setNotice({ type: 'error', text: 'Pilih foto JPG, PNG, atau WebP dengan ukuran maksimal 1 MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      setSettings((current) => ({ ...current, photo: reader.result }));
      setNotice(null);
    };
    reader.onerror = () => setNotice({ type: 'error', text: 'Foto tidak dapat dibaca. Silakan coba lagi.' });
    reader.readAsDataURL(file);
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    if (!settings.fullName.trim()) {
      setNotice({ type: 'error', text: 'Nama tampilan wajib diisi.' });
      return;
    }
    const normalized = { ...settings, fullName: settings.fullName.trim(), email: settings.email.trim(), phone: settings.phone.trim() };
    setBusy(true);
    try {
      await request('/profile',{method:'PUT',body:{name:normalized.fullName,email:normalized.email,phone:normalized.phone,timezone:normalized.timezone,notifications:normalized.notifications,photo:normalized.photo}});
      savePreferences(normalized);
      setSettings(normalized);
      setSavedSettings(normalized);
      setNotice({ type: 'success', text: 'Pengaturan akun berhasil disimpan.' });
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {setBusy(false);}
  };

  const cancelChanges = () => {
    setSettings(savedSettings);
    setNotice(null);
  };

  return (
    <div className="settings-screen account-screen">
      <header className="page-header">
        <div>
          <h1>Pengaturan</h1>
          <p>Kelola profil akun dan preferensi penggunaan Sehat Alami.</p>
        </div>
        <div className="page-header-actions">
          <a className="header-icon" href="/pengingat-booking" aria-label="Notifikasi"><Bell size={19} /></a>
          <a className="header-icon" href="/pengaturan" aria-label="Profil" aria-current="page"><CircleUserRound size={21} /></a>
        </div>
      </header>

      <form className="settings-page account-settings-page" onSubmit={saveSettings}>
        <div className="account-settings-grid">
          <aside className="account-summary settings-card" aria-labelledby="account-summary-title">
            <div className="account-summary-head">
              <div className="account-cover">
                <span className="account-session-badge"><span /> Sesi aktif</span>
              </div>
              <div className="account-avatar">
                {settings.photo ? <img src={settings.photo} alt="Foto profil" /> : <span>{accountInitials(settings.fullName || auth?.user?.name || 'Sehat Alami')}</span>}
                <button type="button" className="account-avatar-edit" onClick={() => photoInputRef.current?.click()} aria-label="Ubah foto profil"><Camera size={16} /></button>
              </div>
              <input ref={photoInputRef} className="settings-photo-input" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Pilih foto profil" onChange={choosePhoto} />
              <h2 id="account-summary-title">{settings.fullName || auth?.user?.name || 'Pengguna'}</h2>
              <p className="account-handle">@{auth?.user?.username || 'akun-demo'}</p>
              <span className="account-role"><ShieldCheck size={15} /> {role}</span>
              <div className="account-photo-actions">
                <button type="button" onClick={() => photoInputRef.current?.click()}>Ubah foto</button>
                {settings.photo && <button type="button" onClick={() => setSettings((current) => ({ ...current, photo: '' }))}>Hapus foto</button>}
              </div>
              <p className="account-photo-hint">JPG, PNG, atau WebP. Maks. 1 MB.</p>
            </div>
            <div className="account-summary-meta">
              <h3>Informasi akun</h3>
              <dl>
                <div><dt>Username login</dt><dd>{auth?.user?.username || '—'}</dd></div>
                <div><dt>Jenis akun</dt><dd>{role}</dd></div>
                <div><dt>Lingkungan</dt><dd>Sistem operasional</dd></div>
              </dl>
            </div>
            <div className="account-signout">
              <button type="button" onClick={logout}><LogOut size={17} /> Keluar dari akun</button>
            </div>
          </aside>

          <div className="account-settings-main">
            <section className="settings-card account-panel" aria-labelledby="profile-settings-title">
              <div className="account-panel-heading"><div className="account-panel-icon"><UserRound size={20} /></div><div><h2 id="profile-settings-title">Informasi profil</h2><p>Perbarui nama tampilan dan kontak untuk akun Anda.</p></div></div>
              <div className="account-field-grid">
                <label className="settings-field account-full-row">
                  <span>Nama tampilan <span className="account-required">*</span></span>
                  <input type="text" name="fullName" value={settings.fullName} onChange={updateSetting} maxLength={80} required autoComplete="name" placeholder="Nama lengkap" />
                </label>
                <label className="settings-field">
                  <span>Email <small>Opsional</small></span>
                  <input type="email" name="email" value={settings.email} onChange={updateSetting} autoComplete="email" maxLength={120} placeholder="nama@email.com" />
                </label>
                <label className="settings-field">
                  <span>Nomor telepon <small>Opsional</small></span>
                  <input type="tel" name="phone" value={settings.phone} onChange={updateSetting} autoComplete="tel" maxLength={32} placeholder="08xx xxxx xxxx" />
                </label>
              </div>
            </section>

            <section className="settings-card account-panel" aria-labelledby="system-settings-title">
              <div className="account-panel-heading"><div className="account-panel-icon"><Settings2 size={20} /></div><div><h2 id="system-settings-title">Preferensi sistem</h2><p>Sesuaikan kenyamanan penggunaan dashboard.</p></div></div>
              <label className="account-preference-row">
                <span className="account-preference-icon"><Bell size={18} /></span>
                <span className="account-preference-text"><strong>Pengingat booking</strong><small>Simpan preferensi pengingat booking.</small></span>
                <input type="checkbox" name="notifications" checked={settings.notifications} onChange={updateSetting} aria-label="Notifikasi Pengingat Booking" className="account-toggle" role="switch" />
              </label>
              <div className="account-preference-row account-timezone">
                <span className="account-preference-icon"><CalendarClock size={18} /></span>
                <label className="account-preference-text" htmlFor="account-timezone"><strong>Zona waktu tampilan</strong><small>Tanggal antarmuka. Jadwal dan laporan menggunakan WIB.</small></label>
                <select name="timezone" id="account-timezone" value={settings.timezone} onChange={updateSetting}>
                  <option value="WIB">WIB</option><option value="WITA">WITA</option><option value="WIT">WIT</option>
                </select>
              </div>
            </section>

            <section className="account-info-note" aria-label="Status pengaturan akun">
              <Info size={19} />
              <p>Pengaturan profil tersimpan pada akun Anda. Username dan role dikelola melalui autentikasi.</p>
            </section>

            <div className="account-save-bar">
              <div className="account-save-status" aria-live="polite">
                {notice ? (
                  <p role={notice.type === 'error' ? 'alert' : 'status'} className={'account-notice ' + notice.type}>
                    {notice.type === 'success' ? <CheckCircle2 size={16} /> : <Info size={16} />}{notice.text}
                  </p>
                ) : (
                  <p className={'account-notice ' + (dirty ? 'pending' : 'ready')}>
                    {dirty ? <Info size={16} /> : <Check size={16} />}
                    {dirty ? 'Ada perubahan yang belum disimpan.' : 'Tidak ada perubahan.'}
                  </p>
                )}
              </div>
              <div className="account-save-actions">
                <button type="button" className="settings-cancel" disabled={!dirty} onClick={cancelChanges}><X size={15} /> Batal</button>
                <button type="submit" className="settings-save" disabled={!dirty||busy}><Save size={16} /> Simpan perubahan</button>
              </div>
            </div>
          </div>
        </div>
      </form>
      <PasswordSettings/>
      {auth?.user.role==='owner'&&<OwnerAccess/>}
    </div>
  );
}
export default SettingsPage;
