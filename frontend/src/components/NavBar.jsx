import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import roleHome from '../roleHome';

function NavBar() {
  const { token, customer, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <Link to={token ? roleHome(role) : '/'} className="brand-link">
          <span className="brand-mark" aria-hidden="true">↗</span> SwiftParcel
        </Link>
      </div>
      <div className="nav-links">
        {!token && (
          <Link to="/" className={isActive('/')}>
            Login
          </Link>
        )}
        {token && (
          <>
            {role === 'customer' && (
              <>
                <Link to="/book" className={isActive('/book')}>Book Parcel</Link>
                <Link to="/my-parcels" className={isActive('/my-parcels')}>My Parcels</Link>
              </>
            )}
            {role === 'admin' && (
              <Link to="/admin" className={isActive('/admin')}>Operations Overview</Link>
            )}
            {role === 'agent' && (
              <Link to="/agent" className={isActive('/agent')}>
                Agent Panel
              </Link>
            )}
            <span className="nav-user">
              <strong>{customer?.name}</strong>
              <small>{role}</small>
            </span>
            <button type="button" onClick={handleLogout} className="btn-secondary">
              Sign out
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

export default NavBar;
