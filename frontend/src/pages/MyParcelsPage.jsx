import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';
import ConfirmDialog from '../components/ConfirmDialog';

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
  const [actionSuccess, setActionSuccess] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const fetchParcels = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/v1/parcels/my', { token });
      setParcels(data.parcels || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError('Unable to load your parcels. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchParcels();
  }, [fetchParcels]);

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setActionError('');
    setActionSuccess('');
    setCancelling(true);
    try {
      const data = await apiRequest(`/api/v1/parcels/${cancelTarget}/cancel`, {
        method: 'PATCH',
        token,
      });
      const updated = data.parcel;
      setParcels((prev) =>
        prev.map((p) => (p.trackingId === updated.trackingId ? { ...p, status: updated.status } : p))
      );
      setActionSuccess(`Parcel ${updated.trackingId} has been cancelled.`);
      setCancelTarget(null);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message || 'Could not cancel parcel');
      setCancelTarget(null);
    } finally {
      setCancelling(false);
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
    )
    .sort((a, b) => {
      if (sortBy === 'charge-desc') return (b.charge || 0) - (a.charge || 0);
      if (sortBy === 'charge-asc') return (a.charge || 0) - (b.charge || 0);
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

  const activeCount = parcels.filter((p) =>
    ['booked', 'in-transit', 'out-for-delivery'].includes(p.status)
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;
  const cancelledCount = parcels.filter((p) => p.status === 'cancelled').length;

  return (
    <main className="page-container">
      <header className="page-header">
        <div>
          <h1>My Parcels</h1>
          <p className="subtitle">Track active shipments, filter by status, or cancel pending bookings.</p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={fetchParcels}
            disabled={loading}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
          <Link to="/book" className="btn-primary">
            Book New Parcel
          </Link>
        </div>
      </header>

      {!loading && !error && (
        <section className="kpi-grid" aria-label="Parcel statistics">
          <div className="kpi-card">
            <span className="kpi-label">Total Shipments</span>
            <strong className="kpi-value">{parcels.length}</strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Active / In-Flight</span>
            <strong className="kpi-value">{activeCount}</strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Delivered</span>
            <strong className="kpi-value">{deliveredCount}</strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Cancelled</span>
            <strong className="kpi-value">{cancelledCount}</strong>
          </div>
        </section>
      )}

      <div className="toolbar">
        <div className="toolbar-group">
          <input
            type="search"
            className="toolbar-control toolbar-search"
            placeholder="Search tracking ID or city…"
            aria-label="Search parcels"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select
            id="statusFilter"
            className="toolbar-control toolbar-select"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'All' ? 'All statuses' : opt}
              </option>
            ))}
          </select>
          <select
            className="toolbar-control toolbar-select"
            aria-label="Sort parcels"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="charge-desc">Charge: High to Low</option>
            <option value="charge-asc">Charge: Low to High</option>
          </select>
        </div>
        <span className="toolbar-count">
          Showing {filteredParcels.length} of {parcels.length}
        </span>
      </div>

      {actionError && (
        <div className="alert alert-error" role="alert">
          <span>{actionError}</span>
        </div>
      )}
      {actionSuccess && (
        <div className="alert alert-success" role="status">
          <span>{actionSuccess}</span>
        </div>
      )}

      {loading && (
        <div className="loading-state" role="status">
          Loading your parcels…
        </div>
      )}

      {!loading && error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn-secondary btn-sm" onClick={fetchParcels}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="empty-state">
          <h3>{parcels.length ? 'No matching parcels' : 'No parcels booked yet'}</h3>
          <p>
            {parcels.length
              ? 'Try clearing your search or selecting a different status filter.'
              : 'Book your first parcel to get a tracking ID and live delivery updates.'}
          </p>
          {parcels.length ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setStatusFilter('All');
                setSearchQuery('');
              }}
            >
              Reset Filters
            </button>
          ) : (
            <Link to="/book" className="btn-primary">
              Book a Parcel
            </Link>
          )}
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
              onCancel={(id) => setCancelTarget(id)}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Parcel Booking?"
        message={`Are you sure you want to cancel parcel ${cancelTarget}? This action cannot be undone.`}
        confirmLabel="Yes, Cancel Parcel"
        cancelLabel="Keep Booking"
        busy={cancelling}
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </main>
  );
}

export default MyParcelsPage;
