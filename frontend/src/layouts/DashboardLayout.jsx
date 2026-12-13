import { useLayoutEffect, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import useSidebar from '../hooks/UseSidebar';
import '../styles/sidebar.css';

function DashboardLayout({ children, scrollToTopKey, className = '' }) {
  const mainContentRef = useRef(null);
  const {
    isOpen,
    openSidebar,
    closeSidebar,
  } = useSidebar();

  useLayoutEffect(() => {
    const mainContent = mainContentRef.current;
    if (!mainContent) {
      return undefined;
    }

    mainContent.scrollTop = 0;
    const frameId = requestAnimationFrame(() => {
      mainContent.scrollTop = 0;
    });

    return () => cancelAnimationFrame(frameId);
  }, [scrollToTopKey]);

  return (
    <div className={`dashboard-layout ${className}`}>
      <Sidebar
        isOpen={isOpen}
        onOpen={openSidebar}
        onClose={closeSidebar}
      />

      <main
        ref={mainContentRef}
        className={`main-content ${isOpen ? 'sidebar-open' : 'sidebar-closed'} ${className}`}
      >
        {children}
      </main>
    </div>
  );
}

export default DashboardLayout;
