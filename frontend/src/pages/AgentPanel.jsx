import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

function AgentPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'agent') return;
    let active = true;
    async function loadAgentData() {
      setLoading(true);
      setError('');
      try {
        const [parcelData, hubData] = await Promise.all([
          apiRequest('/api/v1/parcels', { token }),
          apiRequest('/api/v1/hubs'),
        ]);
        if (active) {
          setParcels(parcelData.parcels || []);
          setHubs(hubData.hubs || []);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (active) setError(err.message || 'Failed to load agent data');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAgentData();
    return () => {
      active = false;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  const handleAdvanceStatus = async (parcel) => {
    const idx = FLOW.indexOf(parcel.status);
    if (idx === -1 || idx >= FLOW.length - 1) return;
    const nextStatus = FLOW[idx + 1];

    try {
      const data = await apiRequest(`/api/v1/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });
      setParcels((prev) =>
        prev.map((p) => (p._id === parcel._id ? { ...p, status: data.parcel.status } : p))
      );
    } catch (err) {
      setError(err.message || 'Failed to update parcel status');
    }
  };

  const handleToggleHub = async (hubId) => {
    try {
      const data = await apiRequest(`/api/v1/hubs/${hubId}`, {
        method: 'PATCH',
        token,
      });
      setHubs((prev) => prev.map((h) => (h._id === hubId ? data.hub : h)));
    } catch (err) {
      setError(err.message || 'Failed to toggle hub status');
    }
  };

  return (
    <div className="page-container">
      <header className="page-heading">
        <h1>Agent operations</h1>
        <p className="subtitle">Update shipment progress and manage hub availability.</p>
      </header>
      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="loading-state">Loading agent dashboard...</div>}

      {!loading && (
        <>
          <div className="card agent-section">
            <h3>Parcel Status Updates</h3>
            {parcels.length === 0 ? (
              <p className="subtitle">No parcels in system.</p>
            ) : (
              <div className="parcel-grid">
                {parcels.map((p) => {
                  const idx = FLOW.indexOf(p.status);
                  const nextStatus = idx !== -1 && idx < FLOW.length - 1 ? FLOW[idx + 1] : null;
                  return (
                    <div key={p._id} className="parcel-card">
                      <div className="parcel-card-header">
                        <span className="tracking-id">{p.trackingId}</span>
                        <span className="status-pill" style={{ backgroundColor: '#334155' }}>
                          {p.status}
                        </span>
                      </div>
                      <div className="parcel-card-body">
                        <p>
                          <strong>Destination:</strong> {p.destinationCity}
                        </p>
                        <p>
                          <strong>Weight:</strong> {p.weightKg} kg ({p.serviceType})
                        </p>
                      </div>
                      {nextStatus && (
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => handleAdvanceStatus(p)}
                        >
                          Move to {nextStatus}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card">
            <h3>Hub Operational Controls</h3>
            <div className="parcel-grid">
              {hubs.map((hub) => (
                <div key={hub._id} className="parcel-card">
                  <div className="parcel-card-header">
                    <strong>{hub.name}</strong>
                    <span
                      className="status-pill"
                      style={{ backgroundColor: hub.isOperational ? '#16a34a' : '#dc2626' }}
                    >
                      {hub.isOperational ? 'Operational' : 'Inactive'}
                    </span>
                  </div>
                  <p>
                    {hub.city} — {hub.pincode}
                  </p>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => handleToggleHub(hub._id)}
                  >
                    Toggle Operational
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default AgentPanel;
