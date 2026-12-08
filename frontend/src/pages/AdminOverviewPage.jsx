import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

export default function AdminOverviewPage() {
  const { token, logout } = useAuth();
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('shipments');
  const [statusFilter, setStatusFilter] = useState('All');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [shipmentData, hubData, userData] = await Promise.all([
        apiRequest('/api/v1/parcels', { token }),
        apiRequest('/api/v1/hubs', { token }),
        apiRequest('/api/v1/admin/users', { token }),
      ]);
      setOverview({ parcels: shipmentData.parcels || [], hubs: hubData.hubs || [] });
      setUsers(userData.users || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message || 'Unable to load the operations overview. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, logout]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const parcels = overview?.parcels || [];
  const hubs = overview?.hubs || [];
  const filteredParcels =
    statusFilter === 'All' ? parcels : parcels.filter((p) => p.status === statusFilter);
  const totalRevenue = parcels
    .filter((p) => p.status !== 'cancelled')
    .reduce((sum, p) => sum + (p.charge || 0), 0);

  return (
    <main className="page-container">
      <header className="page-header">
        <div>
          <h1>Operations Overview</h1>
          <p className="subtitle">
            Monitor shipments, courier hub availability, and registered accounts.
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={loadOverview}
          disabled={loading}
        >
          {loading ? 'Refreshing…' : 'Refresh Data'}
        </button>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}
      {loading && (
        <div className="loading-state" role="status">
          Loading operations overview…
        </div>
      )}

      {!loading && overview && (
        <>
          <section className="kpi-grid" aria-label="Operations totals">
            <div className="kpi-card">
              <span className="kpi-label">Total Shipments</span>
              <strong className="kpi-value">{parcels.length}</strong>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Active Revenue</span>
              <strong className="kpi-value">₹{totalRevenue}</strong>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Operational Hubs</span>
              <strong className="kpi-value">
                {hubs.filter((h) => h.isOperational).length} / {hubs.length}
              </strong>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Registered Accounts</span>
              <strong className="kpi-value">{users.length}</strong>
            </div>
          </section>

          <div className="tabs-bar" role="tablist" aria-label="Admin sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'shipments'}
              className={`tab-btn ${activeTab === 'shipments' ? 'active' : ''}`}
              onClick={() => setActiveTab('shipments')}
            >
              Shipments ({parcels.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'hubs'}
              className={`tab-btn ${activeTab === 'hubs' ? 'active' : ''}`}
              onClick={() => setActiveTab('hubs')}
            >
              Courier Hubs ({hubs.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'users'}
              className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
              onClick={() => setActiveTab('users')}
            >
              Team &amp; Users ({users.length})
            </button>
          </div>

          {activeTab === 'shipments' && (
            <>
              <div className="toolbar">
                <div className="toolbar-group">
                  <select
                    className="toolbar-control toolbar-select"
                    aria-label="Filter shipments by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    {['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'].map(
                      (st) => (
                        <option key={st} value={st}>
                          {st === 'All' ? 'All statuses' : st}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <span className="toolbar-count">
                  Showing {filteredParcels.length} of {parcels.length}
                </span>
              </div>

              {filteredParcels.length ? (
                <div className="parcel-grid">
                  {filteredParcels.map((parcel) => (
                    <ParcelCard key={parcel._id} {...parcel} />
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <h3>No shipments found</h3>
                  <p>No parcels match the selected status filter.</p>
                </div>
              )}
            </>
          )}

          {activeTab === 'hubs' && (
            <div className="parcel-grid">
              {hubs.map((hub) => (
                <article className="parcel-card" key={hub._id}>
                  <div className="parcel-card-header">
                    <strong>{hub.name}</strong>
                    <span
                      className="status-pill"
                      style={{
                        backgroundColor: hub.isOperational ? '#16a34a' : '#dc2626',
                      }}
                    >
                      {hub.isOperational ? 'Operational' : 'Offline'}
                    </span>
                  </div>
                  <dl className="parcel-details" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                    <div>
                      <dt>City</dt>
                      <dd>{hub.city}</dd>
                    </div>
                    <div>
                      <dt>Pincode</dt>
                      <dd>{hub.pincode}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          )}

          {activeTab === 'users' && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    return (
                      <tr key={u._id}>
                        <td>
                          <strong>{u.name}</strong>
                        </td>
                        <td>{u.email}</td>
                        <td>{u.phone || '—'}</td>
                        <td>
                          <span
                            className="status-pill"
                            style={{
                              backgroundColor:
                                u.role === 'admin'
                                  ? '#0f172a'
                                  : u.role === 'agent'
                                    ? '#7c3aed'
                                    : '#2563eb',
                            }}
                          >
                            {u.role}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </main>
  );
}
