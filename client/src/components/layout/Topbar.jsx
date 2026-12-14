import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getAnnouncements } from '../../services/announcementService';

const PAGE_TITLES = {
  '/hr/dashboard': 'HR Dashboard',
  '/manager/dashboard': 'Manager Dashboard',
  '/employee/portal': 'Employee Portal',
  '/dashboard': 'Dashboard Overview',
  '/employees': 'Employee Directory',
  '/departments': 'Department Management',
  '/leaves': 'Leave Management',
  '/attendance': 'Attendance & Time Tracking',
  '/announcements': 'Company Announcements',
  '/training': 'Training & Development',
  '/profile': 'Personal Profile & Security',
};

const Topbar = ({ onToggleSidebar }) => {
  const { user, employee, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [showNotif, setShowNotif] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    let active = true;
    const loadNotifs = async () => {
      try {
        const list = await getAnnouncements();
        if (active) {
          setNotifications(list.slice(0, 4));
        }
      } catch {
        // Ignore transient notification fetch error
      }
    };
    loadNotifs();
    return () => {
      active = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotif(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const title =
    location.pathname === '/employees' && user?.role === 'manager'
      ? 'Team Management'
      : PAGE_TITLES[location.pathname] || 'StaffSync HRMS';

  const importantCount = notifications.filter((n) => n.isImportant).length;

  return (
    <header className="ss-topbar">
      <div className="d-flex align-items-center gap-3">
        <button
          type="button"
          className="btn btn-light border d-lg-none"
          onClick={onToggleSidebar}
          aria-label="Open menu"
        >
          <i className="bi bi-list fs-5" />
        </button>
        <div>
          <h5 className="mb-0 fw-bold" style={{ color: '#0f294a', fontSize: '1.05rem' }}>
            {title}
          </h5>
          <span className="text-muted d-none d-sm-inline" style={{ fontSize: '0.75rem' }}>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 gap-sm-3">
        {/* Notification Bell */}
        <div className="position-relative" ref={notifRef}>
          <button
            type="button"
            className="btn btn-light border position-relative rounded-circle p-2"
            style={{ width: 40, height: 40 }}
            onClick={() => setShowNotif((prev) => !prev)}
            aria-label="Notifications"
          >
            <i className="bi bi-bell text-dark" />
            {notifications.length > 0 && (
              <span
                className="position-absolute top-0 start-100 translate-middle badge rounded-pill"
                style={{ backgroundColor: importantCount > 0 ? '#ef4444' : '#0d9488', fontSize: '0.65rem' }}
              >
                {notifications.length}
              </span>
            )}
          </button>

          {showNotif && (
            <div
              className="ss-dropdown-menu p-0"
              style={{ width: 320, maxWidth: 'calc(100vw - 2rem)' }}
            >
              <div className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom bg-light rounded-top">
                <span className="fw-bold small">Announcements</span>
                <Link
                  to="/announcements"
                  className="small text-decoration-none"
                  style={{ color: '#0d9488' }}
                  onClick={() => setShowNotif(false)}
                >
                  View all
                </Link>
              </div>
              <div className="p-2" style={{ maxHeight: 280, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <p className="text-muted small text-center py-3 mb-0">No announcements yet.</p>
                ) : (
                  notifications.map((item) => (
                    <Link
                      key={item._id}
                      to="/announcements"
                      onClick={() => setShowNotif(false)}
                      className="d-block text-decoration-none p-2 rounded-2 hover-bg-light border-bottom"
                    >
                      <div className="d-flex align-items-center gap-1 mb-1">
                        {item.isImportant && (
                          <span className="badge bg-danger" style={{ fontSize: '0.62rem' }}>
                            Important
                          </span>
                        )}
                        <span className="small fw-semibold text-dark text-truncate">
                          {item.title}
                        </span>
                      </div>
                      <p className="text-muted mb-0 text-truncate" style={{ fontSize: '0.75rem' }}>
                        {item.description}
                      </p>
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div className="position-relative" ref={profileRef}>
          <button
            type="button"
            className="btn btn-light border d-flex align-items-center gap-2 rounded-pill py-1 px-2 pe-3"
            onClick={() => setShowProfileMenu((prev) => !prev)}
          >
            <span className="ss-avatar" style={{ width: 30, height: 30, fontSize: '0.75rem' }}>
              {employee ? `${employee.firstName?.[0] || ''}${employee.lastName?.[0] || ''}` : 'U'}
            </span>
            <span className="d-none d-md-inline small fw-semibold text-dark">
              {employee ? `${employee.firstName} ${employee.lastName}` : user?.email}
            </span>
            <i className="bi bi-chevron-down small text-muted" />
          </button>

          {showProfileMenu && (
            <div className="ss-dropdown-menu py-2">
              <div className="px-3 py-2 border-bottom">
                <div className="fw-semibold small text-dark">
                  {employee ? `${employee.firstName} ${employee.lastName}` : 'User Account'}
                </div>
                <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                  {user?.email}
                </div>
                <span className="badge bg-light text-dark border mt-1 text-uppercase" style={{ fontSize: '0.65rem' }}>
                  {user?.role} {employee?.employeeId ? `• ${employee.employeeId}` : ''}
                </span>
              </div>
              <Link
                to="/profile"
                className="dropdown-item px-3 py-2 small d-flex align-items-center gap-2"
                onClick={() => setShowProfileMenu(false)}
              >
                <i className="bi bi-person-gear" /> My Profile
              </Link>
              <button
                type="button"
                className="dropdown-item px-3 py-2 small text-danger d-flex align-items-center gap-2"
                onClick={handleLogout}
              >
                <i className="bi bi-box-arrow-right" /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
