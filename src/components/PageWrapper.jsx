import { useLocation } from 'react-router-dom';

/**
 * Lightweight route transition wrapper using a fast CSS fade/slide entrance
 * without exit-wait blocking.
 */
const PageWrapper = ({ children }) => {
  const { pathname } = useLocation();

  return (
    <div key={pathname} className="page-wrapper-enter">
      {children}
    </div>
  );
};

export default PageWrapper;
