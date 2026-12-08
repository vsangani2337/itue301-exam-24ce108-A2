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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (token) {
    return <Navigate to={roleHome(role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (isRegister) {
        await apiRequest('/api/v1/auth/register', {
          method: 'POST',
          body: { name, email, password, phone },
        });
        setSuccessMsg('Registration successful. Please log in with your credentials.');
        setIsRegister(false);
        setPassword('');
      } else {
        const data = await apiRequest('/api/v1/auth/login', {
          method: 'POST',
          body: { email, password },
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
    <main className="page-container auth-container">
      <section className="auth-hero">
        <div>
          <h1>Book and track<br />your parcels.</h1>
          <p>Choose a courier hub, see your delivery estimate, and follow every shipment from booking to delivery.</p>
        </div>
        <div className="route-illustration" aria-hidden="true">
          <div className="route-track">
            <span className="route-stop complete">Booked</span>
            <span className="route-stop current">In transit</span>
            <span className="route-stop">Delivered</span>
          </div>
        </div>
      </section>
      <section className="card auth-card">
        <h2>{isRegister ? 'Create your account' : 'Sign in'}</h2>
        <p className="subtitle">
          {isRegister
            ? 'Register to book and track your courier parcels.'
            : 'Sign in to book parcels or manage deliveries.'}
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        <form onSubmit={handleSubmit} className="form">
          {isRegister && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Enter your name"
                />
              </div>
              <div className="form-group">
                <label htmlFor="phone">Phone</label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="you@example.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Please wait...' : isRegister ? 'Register' : 'Login'}
          </button>
        </form>

        <div className="auth-toggle">
          <button
            type="button"
            className="btn-link"
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
              setSuccessMsg('');
            }}
          >
            {isRegister
              ? 'Already have an account? Login'
              : 'New customer? Create an account'}
          </button>
        </div>
      </section>
    </main>
  );
}

export default LoginPage;
