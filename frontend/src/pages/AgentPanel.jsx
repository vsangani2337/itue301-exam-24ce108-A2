import React, { useCallback, useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const STATUS_COLORS = {
  booked: '#2563eb',
  'in-transit': '#d97706',
  'out-for-delivery': '#7c3aed',
  delivered: '#16a34a',
  cancelled: '#6b7280',
};

function AgentPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [activeTab, setActiveTab] = useState('shipments');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const loadAgentData = useCallback(async () => {
    if (role !== 'agent') return;
    setLoading(true);
    setError('');
    try {
      const [parcelData, hubData] = await Promise.all([
        apiRequest('/api/v1/parcels', { token }),
        apiRequest('/api/v1/hubs'),
      ]);
      setParcels(parcelData.parcels || []);
      setHubs(hubData.hubs || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Failed to load agent operations data');
    } finally {
      setLoading(false);
    }
  }, [role, token, logout, navigate]);

  useEffect(() => {
    loadAgentData();
  }, [loadAgentData]);

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  const handleAdvanceStatus = async (parcel) => {
    const idx = FLOW.indexOf(parcel.status);
    if (idx === -1 || idx >= FLOW.length - 1) return;
    const nextStatus = FLOW[idx + 1];
    setError('');
    setFeedback('');

    try {
      const data = await apiRequest(`/api/v1/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });
      setParcels((prev) =>
        prev.map((p) => (p._id === parcel._id ? { ...p, status: data.parcel.status } : p))
      );
      setFeedback(`Updated ${parcel.trackingId} to ${data.parcel.status}.`);
    } catch (err) {
      setError(err.message || 'Failed to update parcel status');
    }
  };

  const handleToggleHub = async (hub) => {
    setError('');
    setFeedback('');
    try {
      const data = await apiRequest(`/api/v1/hubs/${hub._id}`, {
        method: 'PATCH',
        token,
      });
      setHubs((prev) => prev.map((h) => (h._id === hub._id ? data.hub : h)));
      setFeedback(
        `${data.hub.name} is now ${data.hub.isOperational ? 'Operational' : 'Offline'}.`
      );
    } catch (err) {
      setError(err.message || 'Failed to toggle hub status');
    }
  };

  const query = searchQuery.trim().toLowerCase();
  const filteredParcels = parcels
    .filter((p) => (statusFilter === 'All' ? true : p.status === statusFilter))
    .filter((p) =>
      query
        ? p.trackingId.toLowerCase().includes(query) ||
          p.destinationCity.toLowerCase().includes(query)
        : true
    );

  const pendingCount = parcels.filter((p) => p.status === 'booked').length;
  const inTransitCount = parcels.filter((p) =>
    ['in-transit', 'out-for-delivery'].includes(p.status)
  ).length;
  const operationalHubs = hubs.filter((h) => h.isOperational).length;

  return (
    <main className="page-container">
      <header className="page-header">
        <div>
          <h1>Agent Operations Panel</h1>
          <p className="subtitle">Advance shipment stages in sequence and manage hub availability.</p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={loadAgentData}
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
      {feedback && (
        <div className="alert alert-success" role="status">
          <span>{feedback}</span>
        </div>
      )}

      {loading ? (
        <div className="loading-state" role="status">
          Loading agent operations…
        </div>
      ) : (
        <>
          <section className="kpi-grid" aria-label="Agent summary">
            <div className="kpi-card">
              <span className="kpi-label">Total Shipments</span>
              <strong className="kpi-value">{parcels.length}</strong>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Ready for Dispatch</span>
              <strong className="kpi-value">{pendingCount}</strong>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">In Transit</span>
              <strong className="kpi-value">{inTransitCount}</strong>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Operational Hubs</span>
              <strong className="kpi-value">
                {operationalHubs} / {hubs.length}
              </strong>
            </div>
          </section>

          <div className="tabs-bar" role="tablist" aria-label="Agent sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'shipments'}
              className={`tab-btn ${activeTab === 'shipments' ? 'active' : ''}`}
              onClick={() => setActiveTab('shipments')}
            >
              Shipment Status ({parcels.length})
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
          </div>

          {activeTab === 'shipments' && (
            <>
              <div className="toolbar">
                <div className="toolbar-group">
                  <input
                    type="search"
                    className="toolbar-control toolbar-search"
                    placeholder="Search tracking ID or destination…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <select
                    className="toolbar-control toolbar-select"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="All">All statuses</option>
                    {['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'].map(
                      (st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <span className="toolbar-count">
                  Showing {filteredParcels.length} of {parcels.length}
                </span>
              </div>

              {filteredParcels.length === 0 ? (
                <div className="empty-state">
                  <h3>No matching shipments</h3>
                  <p>Adjust your search or status filter to view parcels.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Tracking ID</th>
                        <th>Destination</th>
                        <th>Origin Hub</th>
                        <th>Weight / Tier</th>
                        <th>Status</th>
                        <th>Next Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredParcels.map((p) => {
                        const idx = FLOW.indexOf(p.status);
                        const nextStatus =
                          idx !== -1 && idx < FLOW.length - 1 ? FLOW[idx + 1] : null;
                        return (
                          <tr key={p._id}>
                            <td>
                              <span className="tracking-id">{p.trackingId}</span>
                            </td>
                            <td>
                              <strong>{p.destinationCity}</strong>
                            </td>
                            <td>{p.originHubId?.city || '—'}</td>
                            <td>
                              {p.weightKg} kg · {p.serviceType}
                            </td>
                            <td>
                              <span
                                className="status-pill"
                                style={{
                                  backgroundColor: STATUS_COLORS[p.status] || '#64748b',
                                }}
                              >
                                {p.status}
                              </span>
                            </td>
                            <td>
                              {nextStatus ? (
                                <button
                                  type="button"
                                  className="btn-primary btn-sm"
                                  onClick={() => handleAdvanceStatus(p)}
                                >
                                  Move to {nextStatus}
                                </button>
                              ) : (
                                <span className="field-hint">No further action</span>
                              )}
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

          {activeTab === 'hubs' && (
            <div className="parcel-grid">
              {hubs.map((hub) => (
                <article key={hub._id} className="parcel-card">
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
                  <div className="parcel-card-actions">
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => handleToggleHub(hub)}
                    >
                      {hub.isOperational ? 'Pause Hub' : 'Activate Hub'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default AgentPanel;
