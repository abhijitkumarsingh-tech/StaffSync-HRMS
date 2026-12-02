import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getDashboardPathByRole } from '../../utils/roleRouting';

const Sidebar = ({ isOpen, onClose }) => {
  const { user, employee } = useAuth();
  const role = user?.role;

  const dashboardLabels = {
    hr: 'HR Dashboard',
    manager: 'Manager Dashboard',
    employee: 'Employee Portal',
  };

  const navItems = [
    {
      section: 'Core',
      items: [
        {
          to: getDashboardPathByRole(role),
          icon: 'bi-grid-1x2-fill',
          label: dashboardLabels[role] || 'Dashboard',
          roles: ['hr', 'manager', 'employee'],
        },
        { to: '/attendance', icon: 'bi-clock-history', label: 'Attendance', roles: ['hr', 'manager', 'employee'] },
        { to: '/leaves', icon: 'bi-calendar2-check', label: 'Leave Management', roles: ['hr', 'manager', 'employee'] },
      ],
    },
    {
      section: 'Organization',
      items: [
        {
          to: '/employees',
          icon: 'bi-people-fill',
          label: role === 'manager' ? 'My Team' : 'Employees',
          roles: ['hr', 'manager'],
        },
        { to: '/departments', icon: 'bi-diagram-3-fill', label: 'Departments', roles: ['hr'] },
        { to: '/announcements', icon: 'bi-megaphone-fill', label: 'Announcements', roles: ['hr', 'manager', 'employee'] },
        { to: '/training', icon: 'bi-mortarboard-fill', label: 'Training & L&D', roles: ['hr', 'manager', 'employee'] },
      ],
    },
    {
      section: 'Account',
      items: [
        { to: '/profile', icon: 'bi-person-badge-fill', label: 'My Profile', roles: ['hr', 'manager', 'employee'] },
      ],
    },
  ];

  const roleLabels = {
    hr: 'HR Administrator',
    manager: 'Team Manager',
    employee: 'Employee',
  };

  return (
    <>
      {isOpen && <div className="ss-sidebar-backdrop d-lg-none" onClick={onClose} />}
      <aside className={`ss-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="ss-sidebar-header">
          <div className="ss-brand-badge text-white">
            <span className="ss-brand-icon">
              <i className="bi bi-layers-half" />
            </span>
            <span>StaffSync</span>
          </div>
          <button
            type="button"
            className="btn btn-sm text-white-50 d-lg-none"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <nav className="ss-sidebar-nav">
          {navItems.map((group) => {
            const visibleItems = group.items.filter((item) => item.roles.includes(role));
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.section} className="mb-2">
                <div className="ss-nav-section-label">{group.section}</div>
                {visibleItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onClose}
                    className={({ isActive }) => `ss-nav-link ${isActive ? 'active' : ''}`}
                  >
                    <i className={`bi ${item.icon}`} />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>

        <div className="ss-sidebar-footer">
          <div className="d-flex align-items-center gap-2">
            <div className="ss-avatar">
              {employee ? `${employee.firstName?.[0] || ''}${employee.lastName?.[0] || ''}` : 'SS'}
            </div>
            <div className="min-w-0">
              <div className="text-white small fw-semibold text-truncate">
                {employee ? `${employee.firstName} ${employee.lastName}` : user?.email}
              </div>
              <div className="text-white-50" style={{ fontSize: '0.72rem' }}>
                {roleLabels[role] || role}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
