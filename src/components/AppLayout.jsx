import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopNav from './TopNav';
import RouteErrorBoundary from './RouteErrorBoundary';

const LayoutContext = createContext({
  isSidebarOpen: true,
  toggleSidebar: () => {},
  closeMobile: () => {}
});

// eslint-disable-next-line react-refresh/only-export-components
export const useLayout = () => useContext(LayoutContext);

/**
 * Persistent application shell for authenticated workspace routes.
 * Keeps Sidebar and TopNav mounted across route transitions to eliminate chrome flicker.
 */
const AppLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 768 : true
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 768px)');
    const handleViewportChange = (event) => {
      setIsSidebarOpen(!event.matches);
    };

    mediaQuery.addEventListener('change', handleViewportChange);
    return () => mediaQuery.removeEventListener('change', handleViewportChange);
  }, []);

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen((prev) => !prev);
  }, []);

  const closeMobile = useCallback(() => {
    if (window.innerWidth <= 768) {
      setIsSidebarOpen(false);
    }
  }, []);

  const contextValue = useMemo(
    () => ({ isSidebarOpen, toggleSidebar, closeMobile }),
    [isSidebarOpen, toggleSidebar, closeMobile]
  );

  return (
    <LayoutContext.Provider value={contextValue}>
      <div className="app-container">
        <div
          className={`overlay ${isSidebarOpen ? '' : 'hidden'}`}
          onClick={closeMobile}
          aria-hidden="true"
        />
        <Sidebar isOpen={isSidebarOpen} closeMobile={closeMobile} />

        <div className="main-content">
          <TopNav toggleSidebar={toggleSidebar} />
          <main className="content-area">
            <RouteErrorBoundary>
              <Outlet />
            </RouteErrorBoundary>
          </main>
        </div>
      </div>
    </LayoutContext.Provider>
  );
};

export default AppLayout;
