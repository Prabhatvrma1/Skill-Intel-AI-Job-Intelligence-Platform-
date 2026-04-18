import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import './Sidebar.css';

const NAV_ITEMS = [
  { path: '/dashboard',       icon: 'dashboard',       label: 'Dashboard' },
  { path: '/skills',          icon: 'query_stats',      label: 'Skill Demand' },
  { path: '/recommendations', icon: 'auto_awesome',     label: 'Recommendations' },
  { path: '/analytics',       icon: 'psychology',       label: 'ML Analytics' },
  { path: '/resume',          icon: 'description',      label: 'Resume Analyzer' },
];

const BOTTOM_ITEMS = [
  { path: '/profile',  icon: 'person',   label: 'Profile' },
  { path: '/settings', icon: 'settings', label: 'Settings' },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}>
      {/* Brand */}
      <div className="sidebar__brand">
        <div className="sidebar__logo">
          <span className="material-symbols-rounded">psychology</span>
        </div>
        {!collapsed && (
          <div className="sidebar__brand-text">
            <span className="sidebar__brand-name">Career Curator</span>
            <span className="sidebar__brand-sub">Skill Intel Platform</span>
          </div>
        )}
        <button className="sidebar__toggle" onClick={() => setCollapsed(c => !c)} title="Toggle sidebar">
          <span className="material-symbols-rounded">{collapsed ? 'chevron_right' : 'chevron_left'}</span>
        </button>
      </div>

      {/* Status bar */}
      {!collapsed && (
        <div className="sidebar__status">
          <span className="sidebar__status-dot" />
          <span>Real-time pulse of the global job market</span>
        </div>
      )}

      {/* Main nav */}
      <nav className="sidebar__nav">
        <div className="sidebar__nav-section">
          {!collapsed && <span className="sidebar__nav-label">Navigation</span>}
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `sidebar__nav-item ${isActive ? 'sidebar__nav-item--active' : ''}`
              }
              title={collapsed ? item.label : undefined}
            >
              <span className="material-symbols-rounded sidebar__nav-icon">{item.icon}</span>
              {!collapsed && <span className="sidebar__nav-text">{item.label}</span>}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Bottom nav */}
      <div className="sidebar__bottom">
        {BOTTOM_ITEMS.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `sidebar__nav-item ${isActive ? 'sidebar__nav-item--active' : ''}`
            }
            title={collapsed ? item.label : undefined}
          >
            <span className="material-symbols-rounded sidebar__nav-icon">{item.icon}</span>
            {!collapsed && <span className="sidebar__nav-text">{item.label}</span>}
          </NavLink>
        ))}

        {/* User pill */}
        {!collapsed && (
          <div className="sidebar__user">
            <div className="sidebar__user-avatar">JD</div>
            <div className="sidebar__user-info">
              <span className="sidebar__user-name">John Doe</span>
              <span className="sidebar__user-role">Full Stack Dev</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
