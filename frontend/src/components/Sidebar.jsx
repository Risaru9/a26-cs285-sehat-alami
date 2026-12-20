import {
  PanelLeftClose, PanelLeftOpen, House, ClipboardList, CalendarDays,
  Bell, MessageCircle, Users, ChartNoAxesCombined, Settings, LogOut,
} from 'lucide-react';
import logo from '../assets/logo baru 1.png';
import '../styles/sidebar.css';
import { getAuth, logout } from '../chatApi';
import { accountInitials, useAccountPreferences } from '../accountPreferences';

const menuGroups = [
  { title: 'Operasional', items: [
    { label: 'Dashboard', icon: House, path: '/dashboard' },
    { label: 'Booking', icon: CalendarDays, path: '/booking' },
    { label: 'Pengingat Booking', icon: Bell, path: '/pengingat-booking' },
    { label: 'Rekam Medis', icon: ClipboardList, path: '/rekam-medis' },
    { label: 'Data Pelanggan', icon: Users, path: '/pelanggan' },
  ] },
  { title: 'Analisis', items: [
    { label: 'Potensi Pelanggan', icon: ChartNoAxesCombined, path: '/potensi-pelanggan' },
    { label: 'Chatbot AI', icon: MessageCircle, path: '/chatbot-ai' },
  ] },
];

function Sidebar({ isOpen, onOpen, onClose }) {
  const currentPath = window.location.pathname === '/' ? '/dashboard' : window.location.pathname;
  const auth = getAuth();
  const preferences = useAccountPreferences();
  const name = preferences.fullName || auth?.user?.name || 'Pengguna';
  const initials = accountInitials(name);
  const ToggleIcon = isOpen ? PanelLeftClose : PanelLeftOpen;
  return (
    <aside id="workspace-sidebar" className={'sidebar' + (isOpen ? ' is-open' : ' is-collapsed')} aria-label="Menu utama">
      <div className="sidebar-brand">
        <a href="/dashboard" className="sidebar-logo" aria-label="Sehat Alami Dashboard">
          <img src={logo} alt="Sehat Alami Beauty & Health" />
        </a>
        <button type="button" className="sidebar-close" onClick={isOpen ? onClose : onOpen}
          aria-label={isOpen ? 'Tutup sidebar' : 'Buka sidebar'} aria-expanded={isOpen}>
          <ToggleIcon size={19} strokeWidth={1.8} />
        </button>
      </div>
      <nav className="sidebar-menu" aria-label="Navigasi aplikasi">
        {menuGroups.map((group) => (
          <div key={group.title} className="sidebar-group">
            <h2>{group.title}</h2>
            {group.items.filter(item=>auth?.user.role==='admin'||['/dashboard','/potensi-pelanggan','/chatbot-ai'].includes(item.path)).map((item) => {
              const Icon = item.icon;
              const active = item.path === currentPath;
              return (
                <a href={item.path} key={item.path} className={'sidebar-item' + (active ? ' active' : '')}
                  aria-current={active ? 'page' : undefined} title={item.label}>
                  <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <a href="/pengaturan" className={'sidebar-item' + (currentPath === '/pengaturan' ? ' active' : '')}
          aria-current={currentPath === '/pengaturan' ? 'page' : undefined} title="Pengaturan">
          <Settings size={19} strokeWidth={1.8} /><span>Pengaturan</span>
        </a>
        <a href="/login" className="sidebar-item" title="Logout" onClick={(event) => { event.preventDefault(); logout(); }}>
          <LogOut size={19} strokeWidth={1.8} /><span>Logout</span>
        </a>
        <a href="/pengaturan" className="sidebar-user" aria-label="Buka pengaturan akun" title="Pengaturan akun">
          <span className="sidebar-user-avatar">{preferences.photo ? <img src={preferences.photo} alt="" /> : initials}</span>
          <div className="sidebar-user-info"><strong title={name}>{name}</strong><small>{auth?.user?.role || 'Akun lokal'}</small></div>
        </a>
      </div>
    </aside>
  );
}
export default Sidebar;
