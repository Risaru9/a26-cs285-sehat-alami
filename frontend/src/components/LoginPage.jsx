import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import logo from '../assets/logo baru 1.png';
import '../styles/LoginPage.css';
import { apiRequest, storeAuth } from '../chatApi';

function LoginPage() {
  const [message, setMessage] = useState(()=>{
    const params=new URLSearchParams(window.location.search);
    if(params.has('registered'))return 'Akun berhasil didaftarkan. Silakan masuk.';
    if(params.has('expired'))return 'Sesi Anda berakhir. Silakan masuk kembali.';
    if(params.has('password_changed'))return 'Password diperbarui. Masuk dengan password baru.';
    return '';
  });

  const [busy, setBusy] = useState(false);
  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage('');
    try {
      const auth = await apiRequest('/auth/login', {
        method: 'POST',
        body: { username: String(form.get('username')).trim(), password: form.get('password'),session_mode:'browser' },
      });
      storeAuth(auth);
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
              Masuk dengan akun Owner atau Admin yang telah terdaftar.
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
                maxLength={50}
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
                maxLength={72}
                required
              />
            </label>

            <div className="login-options">
              <button
                type="button"
                className="login-text-button"
                onClick={() => setMessage('Hubungi Owner atau pengelola sistem secara pribadi untuk verifikasi identitas dan pemulihan akun. Jangan mengirim password lama.')}
              >
                Lupa Password ?
              </button>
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
              Aktivasi Akun Admin dengan Undangan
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
