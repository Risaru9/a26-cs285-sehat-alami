import { useCallback, useEffect, useState } from 'react';

const MOBILE_QUERY = '(max-width: 760px)';

const useSidebar = () => {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  const [isOpen, setIsOpen] = useState(() => !window.matchMedia(MOBILE_QUERY).matches);
  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const handleChange = (event) => {
      setIsMobile(event.matches);
      setIsOpen(!event.matches);
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);
  const openSidebar = useCallback(() => setIsOpen(true), []);
  const closeSidebar = useCallback(() => setIsOpen(false), []);
  const toggleSidebar = useCallback(() => setIsOpen((previous) => !previous), []);
  return { isOpen, isMobile, toggleSidebar, openSidebar, closeSidebar };
};
export default useSidebar;
