import {
  Menu,
  ChevronLeft,
  House,
  ClipboardList,
  CalendarDays,
  Bell,
  MessageCircle,
  Users,
  ChartNoAxesCombined,
  Settings,
  LogOut,
} from 'lucide-react';

import logo from '../assets/logo baru 1.png';
import '../styles/sidebar.css';

const menuItems = [
  { label: 'Dashboard', icon: House, path: '/dashboard' },
  { label: 'Rekam Medis', icon: ClipboardList, path: '/rekam-medis' },
  { label: 'Booking', icon: CalendarDays, path: '/booking' },
  { label: 'Pengingat Booking', icon: Bell, path: '/pengingat-booking' },
  { label: 'Chatbot AI', icon: MessageCircle, path: '/chatbot-ai' },
  { label: 'Data Pelanggan', icon: Users, path: '/pelanggan' },
  { label: 'Potensi Pelanggan', icon: ChartNoAxesCombined, path: '/potensi-pelanggan' },
];

function Sidebar({ isOpen, onOpen, onClose }) {
  const currentPath = window.location.pathname === '/'
    ? '/rekam-medis'
    : window.location.pathname;

  if (!isOpen) {
    return (
      <button
        className="sidebar-toggle"
        onClick={onOpen}
        aria-label="Buka sidebar"
      >
        <Menu size={25} />
      </button>
    );
  }

  return (
    <aside className="sidebar">
      <button
        className="sidebar-close"
        onClick={onClose}
        aria-label="Tutup sidebar"
      >
        <ChevronLeft size={22} />
      </button>

      <div className="sidebar-logo">
        <img src={logo} alt="Sehat Alami Beauty & Health" />
      </div>

      <nav className="sidebar-menu">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.path === currentPath;

          return (
            <a
              href={item.path}
              className={`sidebar-item${isActive ? ' active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              title={item.label}
              key={item.label}
            >
              <Icon size={21} />
              <span>{item.label}</span>
            </a>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <a
          href="/pengaturan"
          className={`sidebar-item${currentPath === '/pengaturan' ? ' active' : ''}`}
          aria-current={currentPath === '/pengaturan' ? 'page' : undefined}
          title="Pengaturan"
        >
          <Settings size={21} />
          <span>Pengaturan</span>
        </a>

        <a href="/login" className="sidebar-item" title="Logout">
          <LogOut size={21} />
          <span>Logout</span>
        </a>
      </div>
    </aside>
  );
}

export default Sidebar;
