import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import logo from '../assets/logo baru 1.png';
import '../styles/LoginPage.css';
import { apiRequest, authKey } from '../chatApi';

function LoginPage() {
  const [role, setRole] = useState('Admin');
  const [message, setMessage] = useState(new URLSearchParams(window.location.search).has('registered')?'Akun berhasil didaftarkan. Silakan masuk.':'');

  const [busy, setBusy] = useState(false);
  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage('');
    try {
      const auth = await apiRequest('/auth/login', {
        method: 'POST',
        body: { username: String(form.get('username')).trim(), password: form.get('password') },
      });
      if (auth.user.role !== role.toLowerCase()) {
        setMessage('Pilih jenis akun yang sesuai dengan akun Anda.');
        return;
      }
      sessionStorage.setItem(authKey, JSON.stringify(auth));
      window.location.href = '/dashboard';
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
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

        <section className="login-card" aria-labelledby="login-title">
          <header className="login-heading">
            <h1 id="login-title">Selamat Datang !</h1>
            <p>
              {role === 'Admin'
                ? 'Masuk dengan akun anda untuk mengelola data dan pelayanan'
                : 'Masuk dengan akun owner untuk mengakses semua sistem'}
            </p>
          </header>

          <form className="login-form" onSubmit={handleSubmit}>
            <label className="login-input">
              <span className="login-field-label">Username</span>
              <input
                type="text"
                name="username"
                placeholder="Username"
                autoComplete="username"
                required
              />
            </label>

            <label className="login-input">
              <span className="login-field-label">Password</span>
              <input
                type="password"
                name="password"
                placeholder="Password"
                autoComplete="current-password"
                required
              />
            </label>

            <div className="login-options">
              <button
                type="button"
                className="login-text-button"
                onClick={() => setMessage('Hubungi pengelola akun untuk mengatur ulang password.')}
              >
                Lupa Password ?
              </button>
            </div>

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
              {busy ? 'Memeriksa akun…' : 'Masuk'} <ArrowRight size={18} aria-hidden="true" />
            </button>

            <div className="login-divider" aria-hidden="true">
              <span />
              <strong>ATAU</strong>
              <span />
            </div>

            <a href="/register" className="login-register">
              Daftar Akun
            </a>
            <p className="login-message" role="status" aria-live="polite">
              {message}
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}

export default LoginPage;
