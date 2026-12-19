import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import logo from '../assets/logo baru 1.png';
import '../styles/LoginPage.css';
import '../styles/RegisterPage.css';
import { apiRequest } from '../chatApi';

function RegisterPage() {
  const [role, setRole] = useState('Admin');
  const [message, setMessage] = useState('');

  const [busy,setBusy]=useState(false);
  const handleSubmit = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    if (formData.get('password') !== formData.get('confirmPassword')) {
      setMessage('Konfirmasi password tidak sama.');
      return;
    }

    setBusy(true);
    try {
      await apiRequest('/auth/register',{method:'POST',body:{name:String(formData.get('fullName')).trim(),username:String(formData.get('username')).trim(),email:String(formData.get('email')).trim(),password:formData.get('password'),role:role.toLowerCase(),invitation_code:formData.get('invitationCode')}});
      window.location.href='/login?registered=1';
    }catch(error){setMessage(error.message);}finally{setBusy(false);}
  };

  return (
    <main className="login-page">
      <div className="login-layout">
        <div className="login-brand">
          <img src={logo} alt="Sehat Alami Beauty & Health" />
          <div className="login-brand-copy">
            <h2>Sistem operasional Sehat Alami</h2>
            <p>Booking, rekam medis, dan analisis pelanggan dalam satu tempat.</p>
          </div>
        </div>

        <section className="login-card register-card" aria-labelledby="register-title">
          <header className="login-heading">
            <h1 id="register-title">Daftar Akun</h1>
            <p>
              {role === 'Admin'
                ? 'Buat akun baru untuk mengakses sistem'
                : 'Buat akun baru sebagai owner untuk mengakses semua sistem'}
            </p>
          </header>

          <form className="login-form register-form" onSubmit={handleSubmit}>
            <label className="login-input"><span className="login-field-label">Username</span><input name="username" type="text" autoComplete="username" minLength={3} pattern="[A-Za-z0-9]+" required placeholder="Username"/></label>
            <label className="login-input"><span className="login-field-label">Kode undangan</span><input name="invitationCode" type="password" required placeholder="Kode dari pengelola"/></label>
            <label className="login-input">
              <span className="login-field-label">Nama Lengkap</span>
              <input
                type="text"
                name="fullName"
                placeholder="Nama Lengkap"
                autoComplete="name"
                required
              />
            </label>

            <label className="login-input">
              <span className="login-field-label">Email</span>
              <input
                type="email"
                name="email"
                placeholder="Email"
                autoComplete="email"
                required
              />
            </label>

            <label className="login-input">
              <span className="login-field-label">Password</span>
              <input
                type="password"
                name="password"
                placeholder="Password"
                autoComplete="new-password" minLength={8} maxLength={72}
                required
              />
            </label>

            <label className="login-input">
              <span className="login-field-label">Konfirmasi Password</span>
              <input
                type="password"
                name="confirmPassword"
                placeholder="Konfirmasi Password"
                autoComplete="new-password" minLength={8} maxLength={72}
                required
              />
            </label>

            <div className="login-role-switch" role="group" aria-label="Pilih jenis akun">
              {['Admin', 'Owner'].map((option) => (
                <button
                  type="button"
                  className={role === option ? 'selected' : ''}
                  aria-pressed={role === option}
                  key={option}
                  onClick={() => {
                    setRole(option);
                    setMessage('');
                  }}
                >
                  {option}
                </button>
              ))}
            </div>

            <button type="submit" className="login-submit" disabled={busy}>
              Daftar Akun <ArrowRight size={18} aria-hidden="true" />
            </button>

            <p className="login-signup">
              Sudah punya akun ?{' '}
              <a href="/login" className="login-text-button">
                Masuk disini
              </a>
            </p>
            <p className="login-message" role="status" aria-live="polite">
              {message}
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}

export default RegisterPage;
