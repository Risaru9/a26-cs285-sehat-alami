import { useEffect, useRef, useState } from 'react';
import { Bell, CircleUserRound } from 'lucide-react';
import '../styles/SettingsPage.css';

const initialSettings = {
  fullName: '',
  email: '',
  phone: '',
  notifications: true,
  timezone: 'WIB',
};

function SettingsPage() {
  const [settings, setSettings] = useState(initialSettings);
  const [savedSettings, setSavedSettings] = useState(initialSettings);
  const [photoUrl, setPhotoUrl] = useState('');
  const [notice, setNotice] = useState('');
  const photoInputRef = useRef(null);

  useEffect(() => () => {
    if (photoUrl) {
      URL.revokeObjectURL(photoUrl);
    }
  }, [photoUrl]);

  const updateSetting = (event) => {
    const { name, value, checked, type } = event.target;
    setSettings((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setNotice('');
  };

  const saveSettings = (event) => {
    event.preventDefault();
    setSavedSettings(settings);
    setNotice('Perubahan pengaturan berhasil disimpan.');
  };

  const cancelChanges = () => {
    setSettings(savedSettings);
    setNotice('');
  };

  return (
    <div className="settings-screen">
      <header className="page-header">
        <div>
          <h1>Pengaturan</h1>
          <p>Kelola profil dan sistem</p>
        </div>
        <div className="page-header-actions">
          <button type="button" className="header-icon" aria-label="Notifikasi">
            <Bell size={19} />
          </button>
          <button type="button" className="header-icon" aria-label="Profil">
            <CircleUserRound size={32} />
          </button>
        </div>
      </header>

      <form className="settings-page" onSubmit={saveSettings}>
        <div className="settings-panels">
          <section className="settings-card profile-settings" aria-labelledby="profile-settings-title">
            <h2 id="profile-settings-title">Informasi Profil</h2>
            <div className="settings-photo-control">
              <div className="settings-photo-frame">
                {photoUrl
                  ? <img src={photoUrl} alt="Foto profil" />
                  : <CircleUserRound size={48} aria-hidden="true" />}
              </div>
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
              >
                Ubah Foto
              </button>
              <input
                ref={photoInputRef}
                className="settings-photo-input"
                type="file"
                accept="image/*"
                aria-label="Pilih foto profil"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    setPhotoUrl(URL.createObjectURL(file));
                  }
                }}
              />
            </div>

            <label className="settings-field">
              <span>Nama Lengkap</span>
              <input
                type="text"
                name="fullName"
                value={settings.fullName}
                onChange={updateSetting}
                placeholder="Isi nama anda disini...."
                autoComplete="name"
              />
            </label>

            <label className="settings-field">
              <span>Email</span>
              <input
                type="email"
                name="email"
                value={settings.email}
                onChange={updateSetting}
                placeholder="Isi email anda disini..."
                autoComplete="email"
              />
            </label>

            <label className="settings-field">
              <span>Nomor Telpon</span>
              <input
                type="tel"
                name="phone"
                value={settings.phone}
                onChange={updateSetting}
                placeholder="Isi nomor telpon anda disini......"
                autoComplete="tel"
              />
            </label>
          </section>

          <section className="settings-card system-settings" aria-labelledby="system-settings-title">
            <h2 id="system-settings-title">Pengaturan Sistem</h2>
            <label className="settings-notification">
              <span>
                <strong>Notifikasi</strong>
                <small>Pengingat Booking</small>
              </span>
              <input
                type="checkbox"
                name="notifications"
                checked={settings.notifications}
                onChange={updateSetting}
                aria-label="Notifikasi Pengingat Booking"
              />
            </label>

            <label className="settings-field timezone-field">
              <span>Lokasi</span>
              <small>Zona Waktu</small>
              <select
                name="timezone"
                value={settings.timezone}
                onChange={updateSetting}
              >
                <option value="WIB">WIB (Waktu Indonesia Barat)</option>
                <option value="WITA">WITA (Waktu Indonesia Tengah)</option>
                <option value="WIT">WIT (Waktu Indonesia Timur)</option>
              </select>
            </label>
          </section>
        </div>

        <div className="settings-actions">
          {notice && <p className="settings-notice" role="status">{notice}</p>}
          <button type="button" className="settings-cancel" onClick={cancelChanges}>
            Batal
          </button>
          <button type="submit" className="settings-save">
            Simpan Perubahan
          </button>
        </div>
      </form>
    </div>
  );
}

export default SettingsPage;
