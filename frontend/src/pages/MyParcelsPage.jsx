import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    let active = true;
    async function fetchParcels() {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest('/api/v1/parcels/my', { token });
        if (active) {
          setParcels(data.parcels || []);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (active) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchParcels();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    setActionError('');
    try {
      const data = await apiRequest(`/api/v1/parcels/${trackingId}/cancel`, {
        method: 'PATCH',
        token,
      });
      const updated = data.parcel;
      setParcels((prev) =>
        prev.map((p) => (p.trackingId === updated.trackingId ? { ...p, status: updated.status } : p))
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message || 'Could not cancel parcel');
    }
  };

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((p) => p.status === statusFilter);

  return (
    <main className="page-container">
      <header className="page-heading page-heading-actions">
        <div>
          <h1>My parcels</h1>
          <p className="subtitle">Track shipments and manage your bookings.</p>
        </div>
        <Link to="/book" className="btn-primary">New booking <span aria-hidden="true">↗</span></Link>
      </header>

      {!loading && !error && (
        <section className="parcel-summary" aria-label="Shipment overview">
          <div><span>Total shipments</span><strong>{parcels.length}</strong></div>
          <div><span>On the move</span><strong>{parcels.filter((p) => ['in-transit', 'out-for-delivery'].includes(p.status)).length}</strong></div>
          <div><span>Delivered</span><strong>{parcels.filter((p) => p.status === 'delivered').length}</strong></div>
        </section>
      )}

      <div className="filter-bar">
        <label htmlFor="statusFilter">Filter by status:</label>
        <select
          id="statusFilter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {loading && <div className="loading-state">Loading your parcels...</div>}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="placeholder-box">
          <strong>{parcels.length ? 'No shipments match this status' : 'No parcels booked yet'}</strong>
          {!parcels.length && <Link to="/book" className="btn-link">Book your first parcel</Link>}
        </div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id || parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </main>
  );
}

export default MyParcelsPage;
