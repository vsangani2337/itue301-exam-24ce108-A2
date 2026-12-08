import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import roleHome from '../roleHome';

function NavBar() {
  const { token, customer, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');
  const initials = (customer?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link
          to={token ? roleHome(role) : '/'}
          className="brand-link"
          onClick={() => setMenuOpen(false)}
        >
          <span className="brand-mark" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
              <path d="m3.3 7 8.7 5 8.7-5" />
              <path d="M12 22V12" />
            </svg>
          </span>
          <span className="brand-text">
            <strong>SwiftParcel</strong>
            <small>Courier Platform</small>
          </span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {menuOpen ? (
              <path d="M18 6 6 18M6 6l12 12" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>

        <nav className={`topbar-nav ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          <div className="nav-links">
            {!token && (
              <Link
                to="/"
                className={isActive('/')}
                onClick={() => setMenuOpen(false)}
              >
                Sign in
              </Link>
            )}
            {token && role === 'customer' && (
              <>
                <Link
                  to="/book"
                  aria-current={location.pathname === '/book' ? 'page' : undefined}
                  className={isActive('/book')}
                  onClick={() => setMenuOpen(false)}
                >
                  Book Parcel
                </Link>
                <Link
                  to="/my-parcels"
                  aria-current={location.pathname === '/my-parcels' ? 'page' : undefined}
                  className={isActive('/my-parcels')}
                  onClick={() => setMenuOpen(false)}
                >
                  My Parcels
                </Link>
              </>
            )}
            {token && role === 'agent' && (
              <Link
                to="/agent"
                aria-current={location.pathname === '/agent' ? 'page' : undefined}
                className={isActive('/agent')}
                onClick={() => setMenuOpen(false)}
              >
                Agent Panel
              </Link>
            )}
            {token && role === 'admin' && (
              <Link
                to="/admin"
                aria-current={location.pathname === '/admin' ? 'page' : undefined}
                className={isActive('/admin')}
                onClick={() => setMenuOpen(false)}
              >
                Operations Overview
              </Link>
            )}
          </div>

          {token && (
            <div className="nav-account-tools">
              <div className="nav-user">
                <span className="user-avatar" aria-hidden="true">{initials}</span>
                <div className="user-meta">
                  <strong>{customer?.name}</strong>
                  <small>{role}</small>
                </div>
              </div>
              <button type="button" onClick={handleLogout} className="btn btn-ghost btn-sm">
                Sign out
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}

export default NavBar;
