import { useState } from 'react';

const useSidebar = () => {
  const [isOpen, setIsOpen] = useState(true);

  const toggleSidebar = () => {
    setIsOpen((prev) => !prev);
  };

  const openSidebar = () => {
    setIsOpen(true);
  };

  const closeSidebar = () => {
    setIsOpen(false);
  };

  return {
    isOpen,
    toggleSidebar,
    openSidebar,
    closeSidebar,
  };
};

export default useSidebar;
