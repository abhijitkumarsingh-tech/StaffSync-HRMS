import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';

const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="ss-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="ss-main">
        <Topbar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
        <main className="ss-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
