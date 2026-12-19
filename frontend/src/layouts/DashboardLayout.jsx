import { useEffect, useLayoutEffect, useRef } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import useSidebar from '../hooks/UseSidebar';
import '../styles/sidebar.css';

function DashboardLayout({ children, scrollToTopKey, className = '' }) {
  const mainContentRef = useRef(null);
  const { isOpen, openSidebar, closeSidebar, isMobile } = useSidebar();

  useLayoutEffect(() => {
    const mainContent = mainContentRef.current;
    if (!mainContent) return undefined;
    mainContent.scrollTop = 0;
    if (isMobile) window.scrollTo(0, 0);
    const frameId = requestAnimationFrame(() => { mainContent.scrollTop = 0; });
    return () => cancelAnimationFrame(frameId);
  }, [scrollToTopKey, isMobile]);

  useEffect(() => {
    if (!isMobile || !isOpen) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') closeSidebar(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isMobile, closeSidebar]);

  return (
    <div className={'dashboard-layout workspace-ui ' + className + (isOpen ? ' workspace-expanded' : ' workspace-collapsed')}>
      <div className="workspace-mobile-bar">
        <button type="button" aria-label="Buka menu navigasi" aria-controls="workspace-sidebar" aria-expanded={isOpen} onClick={openSidebar}>
          <Menu size={23} />
        </button>
        <a href="/dashboard">Sehat Alami</a>
      </div>
      {isMobile && isOpen && <button type="button" className="workspace-backdrop" aria-label="Tutup menu navigasi" onClick={closeSidebar} />}
      <Sidebar isOpen={isOpen} onOpen={openSidebar} onClose={closeSidebar} />
      <main ref={mainContentRef} className={'main-content ' + (isOpen ? 'sidebar-open ' : 'sidebar-closed ') + className} inert={isMobile && isOpen ? true : undefined}>
        {children}
      </main>
    </div>
  );
}
export default DashboardLayout;
