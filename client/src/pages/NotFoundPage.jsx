import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPathByRole } from '../utils/roleRouting';

const NotFoundPage = () => {
  const { isAuthenticated, user } = useAuth();
  const fallbackPath = isAuthenticated ? getDashboardPathByRole(user?.role) : '/login';

  return (
    <div className="ss-auth-wrapper">
      <div className="ss-card p-5 text-center" style={{ maxWidth: 460 }}>
        <div
          className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-circle"
          style={{
            width: 64,
            height: 64,
            backgroundColor: 'var(--ss-emerald-soft)',
            border: '1px solid var(--ss-emerald-border)',
            color: 'var(--ss-emerald-bright)',
          }}
        >
          <i className="bi bi-compass fs-3" />
        </div>
        <h1 className="display-4 ss-page-title mb-2">404</h1>
        <p className="text-muted mb-4">The page you are looking for does not exist or was moved.</p>
        <Link to={fallbackPath} className="btn btn-teal px-4">
          {isAuthenticated ? 'Return to Dashboard' : 'Go to Login'}
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
