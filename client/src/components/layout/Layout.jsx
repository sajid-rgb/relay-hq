import React, { useState, Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { PageLoader } from '../../routes/AppRoutes';

export const Layout = () => {
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('relay_sidebar_collapsed') === 'true';
  });

  const toggleSidebar = () => {
    setCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('relay_sidebar_collapsed', String(next));
      return next;
    });
  };

  return (
    <div className={`app-layout ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={toggleSidebar}
      />
      <div className="main-wrapper">
        <Header onToggleSidebar={toggleSidebar} />
        <main className="content-area">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};
