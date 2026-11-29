import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

class RouteErrorBoundaryInner extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[TravelOps Route Error Boundary]', this.props.pathname, error, errorInfo);
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.pathname !== this.props.pathname) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="page-container fade-in"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '58vh'
          }}
        >
          <div
            className="card glass"
            style={{
              maxWidth: '520px',
              width: '100%',
              textAlign: 'center',
              padding: '2rem 1.75rem',
              borderColor: 'rgba(244, 63, 94, 0.35)'
            }}
          >
            <div
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '14px',
                margin: '0 auto 1rem',
                background: 'rgba(244, 63, 94, 0.14)',
                border: '1px solid rgba(244, 63, 94, 0.35)',
                color: '#fb7185',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <AlertTriangle size={26} />
            </div>

            <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-main)' }}>
              Halaman Mengalami Kendala Tampilan
            </h2>
            <p style={{ margin: '0 0 1.25rem', fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              Komponen pada halaman ini mengalami error saat dimuat, namun navigasi aplikasi tetap aktif.
              {this.state.error?.message ? ` (${this.state.error.message})` : ''}
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={this.handleRetry}>
                <RefreshCw size={15} /> Coba Muat Ulang Bagian Ini
              </button>
              <button type="button" className="btn btn-secondary" onClick={this.props.onGoHome}>
                <Home size={15} /> Kembali ke Beranda
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Isolates rendering errors to the active page content area so Sidebar & TopNav remain functional.
 */
const RouteErrorBoundary = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <RouteErrorBoundaryInner
      pathname={location.pathname}
      onGoHome={() => navigate('/')}
    >
      {children}
    </RouteErrorBoundaryInner>
  );
};

export default RouteErrorBoundary;
