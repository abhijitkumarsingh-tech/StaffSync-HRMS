import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPathByRole } from '../utils/roleRouting';

const NotFoundPage = () => {
  const { isAuthenticated, user } = useAuth();
  const fallbackPath = isAuthenticated ? getDashboardPathByRole(user?.role) : '/login';

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light p-4">
      <div className="text-center">
        <h1 className="display-4 fw-bold" style={{ color: '#0f294a' }}>
          404
        </h1>
        <p className="text-muted mb-4">The page you are looking for does not exist or was moved.</p>
        <Link to={fallbackPath} className="btn btn-teal px-4">
          {isAuthenticated ? 'Return to Dashboard' : 'Go to Login'}
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
