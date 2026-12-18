import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import logo from '../assets/logo baru 1.png';
import '../styles/LoginPage.css';

function LoginPage() {
  const [role, setRole] = useState('Admin');
  const [message, setMessage] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    setMessage('Login belum terhubung ke layanan autentikasi.');
  };

  return (
    <main className="login-page">
      <div className="login-layout">
        <div className="login-brand">
          <img src={logo} alt="Sehat Alami Beauty & Health" />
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
              <span className="sr-only">Email</span>
              <input
                type="email"
                name="email"
                placeholder="Email"
                autoComplete="email"
                required
              />
            </label>

            <label className="login-input">
              <span className="sr-only">Password</span>
              <input
                type="password"
                name="password"
                placeholder="Password"
                autoComplete="current-password"
                required
              />
            </label>

            <div className="login-options">
              <label className="remember-option">
                <input type="checkbox" name="remember" />
                <span>Ingatkan saya</span>
              </label>
              <button
                type="button"
                className="login-text-button"
                onClick={() => setMessage('Fitur lupa password belum tersedia.')}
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

            <button type="submit" className="login-submit">
              Masuk <ArrowRight size={18} aria-hidden="true" />
            </button>

            <div className="login-divider" aria-hidden="true">
              <span />
              <strong>ATAU</strong>
              <span />
            </div>

            <a href="/register" className="login-register">
              Daftar Akun
            </a>
            <p className="login-signup">
              Belum punya akun ?{' '}
              <a href="/register" className="login-text-button">
                Daftar disini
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

export default LoginPage;
