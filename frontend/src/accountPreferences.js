import { useEffect, useState } from 'react';
import { getAuth } from './chatApi';

const changeEvent = 'sehat-account-preferences-changed';

function preferenceKey() {
  const user = getAuth()?.user;
  return user ? 'sehat-preferences-' + user.id : null;
}

export function readPreferences() {
  const defaults = {
    fullName: getAuth()?.user?.name || '',
    email: '',
    phone: '',
    notifications: true,
    timezone: 'WIB',
    photo: '',
  };
  try {
    const key = preferenceKey();
    if (!key) return defaults;
    const stored = JSON.parse(sessionStorage.getItem(key));
    if (!stored) return defaults;
    return {
      fullName: typeof stored.fullName === 'string' && stored.fullName.trim() ? stored.fullName : defaults.fullName,
      email: typeof stored.email === 'string' ? stored.email : '',
      phone: typeof stored.phone === 'string' ? stored.phone : '',
      notifications: typeof stored.notifications === 'boolean' ? stored.notifications : true,
      timezone: ['WIB', 'WITA', 'WIT'].includes(stored.timezone) ? stored.timezone : 'WIB',
      photo: typeof stored.photo === 'string' && /^data:image\/(?:jpeg|png|webp);base64,/.test(stored.photo) ? stored.photo : '',
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(preferences) {
  const key = preferenceKey();
  if (!key) throw new Error('Sesi akun sudah berakhir.');
  sessionStorage.setItem(key, JSON.stringify(preferences));
  window.dispatchEvent(new Event(changeEvent));
}

export function useAccountPreferences() {
  const [preferences, setPreferences] = useState(readPreferences);
  useEffect(() => {
    const refresh = () => setPreferences(readPreferences());
    window.addEventListener(changeEvent, refresh);
    return () => window.removeEventListener(changeEvent, refresh);
  }, []);
  return preferences;
}

export function accountInitials(name) {
  return name.trim().split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase() || 'SA';
}
