import { useId, useState } from 'react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import logo from '../assets/logo baru 1.png';
import '../styles/LoginPage.css';
import '../styles/RegisterPage.css';
import { apiRequest } from '../chatApi';

function SecretField({ label, ...inputProps }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  const action = (visible ? 'Sembunyikan ' : 'Tampilkan ') + label.toLowerCase();

  return (
    <div className="login-input">
      <label className="login-field-label" htmlFor={id}>{label}</label>
      <div className="register-secret-field">
        <input {...inputProps} id={id} type={visible ? 'text' : 'password'} required spellCheck={false} autoCapitalize="none" />
        <button type="button" aria-controls={id} aria-label={action} title={action} onClick={() => setVisible(value => !value)}>
          <Icon size={19} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function RegisterPage() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const handleSubmit = async (event) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get('password'));
    if (password !== fields.get('confirmPassword')) {
      setMessage('Konfirmasi password tidak sama.'); return;
    }
    if ([...password].length < 15 || new TextEncoder().encode(password).length > 72) {
      setMessage('Password minimal 15 karakter dan maksimal 72 byte UTF-8.'); return;
    }
    setBusy(true); setMessage('');
    try {
      await apiRequest('/auth/register', {
        method: 'POST',
        body: { name: String(fields.get('fullName')).trim(), username: String(fields.get('username')).trim(),
          email: String(fields.get('email')).trim(), password, invitation_code: String(fields.get('invitationCode')).trim() }
      });
      window.location.href = '/login?registered=1';
    } catch (error) { setMessage(error.message); } finally { setBusy(false); }
  };
  return (
    <main className="login-page">
      <div className="login-layout">
        <div className="login-brand">
          <img src={logo} alt="Sehat Alami Beauty & Health" />
          <div className="login-brand-copy"><h2>Sistem operasional Sehat Alami</h2><p>Booking, rekam medis, dan analisis pelanggan dalam satu tempat.</p></div>
        </div>
        <section className="login-card register-card" aria-labelledby="register-title">
          <header className="login-heading">
            <h1 id="register-title">Aktivasi Akun Admin</h1>
            <p>Minta undangan dari Owner. Kode berlaku 24 jam dan dapat digunakan sekali, bersama username serta email yang tertera pada undangan.</p>
          </header>
          <form className="login-form register-form" onSubmit={handleSubmit}>
            <label className="login-input"><span className="login-field-label">Username dari undangan</span><input name="username" type="text" autoComplete="username" minLength={3} maxLength={50} pattern="[A-Za-z0-9]+" required placeholder="Username"/></label>
            <SecretField label="Kode undangan sekali pakai" name="invitationCode" minLength={32} maxLength={32} autoComplete="off" placeholder="Kode pribadi dari Owner" />
            <label className="login-input"><span className="login-field-label">Nama lengkap</span><input type="text" name="fullName" placeholder="Nama lengkap" autoComplete="name" maxLength={100} required/></label>
            <label className="login-input"><span className="login-field-label">Email dari undangan</span><input type="email" name="email" placeholder="Email" autoComplete="email" maxLength={120} required/></label>
            <SecretField label="Password" name="password" placeholder="Minimal 15 karakter" autoComplete="new-password" minLength={15} maxLength={72} />
            <SecretField label="Konfirmasi Password" name="confirmPassword" placeholder="Konfirmasi Password" autoComplete="new-password" minLength={15} maxLength={72} />
            <small>Gunakan frasa sandi yang unik dan mudah Anda ingat.</small>
            <button type="submit" className="login-submit" disabled={busy}>{busy?'Memverifikasi undangan...':'Aktifkan Akun'} <ArrowRight size={18} aria-hidden="true" /></button>
            <p className="login-signup">Sudah punya akun? <a href="/login" className="login-text-button">Masuk</a></p>
            <p className="login-message" role="status" aria-live="polite">{message}</p>
          </form>
        </section>
      </div>
    </main>
  );
}

export default RegisterPage;
