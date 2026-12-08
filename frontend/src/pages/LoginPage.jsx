import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import roleHome from '../roleHome';

function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (token) {
    return <Navigate to={roleHome(role)} replace />;
  }

  const switchMode = (registerMode) => {
    setIsRegister(registerMode);
    setError('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        await apiRequest('/api/v1/auth/register', {
          method: 'POST',
          body: { name: name.trim(), email: email.trim(), password, phone: phone.trim() },
        });
        setSuccessMsg('Account created. Sign in with your email and password.');
        setIsRegister(false);
        setPassword('');
      } else {
        const data = await apiRequest('/api/v1/auth/login', {
          method: 'POST',
          body: { email: email.trim(), password },
        });
        login(data.token, data.customer);
        navigate(roleHome(data.customer.role));
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-layout">
      <section className="auth-info-panel">
        <div>
          <span className="auth-badge">SwiftParcel Dispatch</span>
          <h1>Courier booking and live shipment tracking.</h1>
          <p>
            Book parcels from operational regional hubs, view transparent rate estimates before dispatch, and track every status transition in real time.
          </p>
        </div>
        <ol className="auth-steps">
          <li>
            <span className="step-num">1</span>
            <span>Select an active origin hub and enter parcel weight and service tier.</span>
          </li>
          <li>
            <span className="step-num">2</span>
            <span>Receive a unique tracking ID immediately upon booking confirmation.</span>
          </li>
          <li>
            <span className="step-num">3</span>
            <span>Filter shipments by status or cancel pending bookings before dispatch.</span>
          </li>
        </ol>
      </section>

      <section className="card">
        <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`auth-tab ${!isRegister ? 'active' : ''}`}
            onClick={() => switchMode(false)}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`auth-tab ${isRegister ? 'active' : ''}`}
            onClick={() => switchMode(true)}
          >
            Create account
          </button>
        </div>

        <h2>{isRegister ? 'Create customer account' : 'Welcome back'}</h2>
        <p className="subtitle" style={{ marginBottom: '1.15rem' }}>
          {isRegister
            ? 'Register a customer account to book and manage parcels.'
            : 'Sign in with your SwiftParcel credentials to continue.'}
        </p>

        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {successMsg && <div className="alert alert-success" role="status">{successMsg}</div>}

        <form onSubmit={handleSubmit} className="form">
          {isRegister && (
            <div className="form-grid-2">
              <div className="form-group">
                <label htmlFor="name">
                  Full Name <span className="required-mark">*</span>
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Aarav Patel"
                />
              </div>
              <div className="form-group">
                <label htmlFor="phone">Phone</label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">
              Email address <span className="required-mark">*</span>
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="name@example.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">
              Password <span className="required-mark">*</span>
            </label>
            <div className="input-with-action">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                placeholder="Minimum 6 characters"
              />
              <button
                type="button"
                className="input-inline-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading
              ? isRegister
                ? 'Creating account…'
                : 'Signing in…'
              : isRegister
                ? 'Create Account'
                : 'Sign In'}
          </button>
        </form>
      </section>
    </main>
  );
}

export default LoginPage;
