import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

export default function AdminOverviewPage() {
  const { token, logout } = useAuth();
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const options = { token, signal: controller.signal };

    Promise.all([
      apiRequest('/api/v1/parcels', options),
      apiRequest('/api/v1/hubs', options),
    ]).then(([shipmentData, hubData]) => {
      if (!controller.signal.aborted) {
        setOverview({ parcels: shipmentData.parcels, hubs: hubData.hubs });
      }
    }).catch((err) => {
      if (controller.signal.aborted) return;
      if (err.status === 401) logout();
      else setError('Unable to load the operations overview. Please try again.');
    });

    return () => controller.abort();
  }, [token, logout]);

  return (
    <main className="page-container">
      <header className="page-heading">
        <h1>Operations overview</h1>
        <p className="subtitle">Monitor shipments and hub availability across SwiftParcel.</p>
      </header>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {!overview && !error && <div className="loading-state" role="status">Loading operations overview…</div>}
      {overview && (
        <>
          <section className="parcel-summary" aria-label="Operations totals">
            <div><span>Total shipments</span><strong>{overview.parcels.length}</strong></div>
            <div><span>Delivered</span><strong>{overview.parcels.filter((parcel) => parcel.status === 'delivered').length}</strong></div>
            <div><span>Operational hubs</span><strong>{overview.hubs.filter((hub) => hub.isOperational).length} / {overview.hubs.length}</strong></div>
          </section>
          <section className="card agent-section" aria-labelledby="admin-hubs">
            <h2 id="admin-hubs">Courier hubs</h2>
            {overview.hubs.length ? (
              <div className="parcel-grid">
                {overview.hubs.map((hub) => (
                  <article className="parcel-card" key={hub._id}>
                    <strong>{hub.name}</strong>
                    <span>{hub.city} · {hub.pincode}</span>
                    <span>{hub.isOperational ? 'Operational' : 'Offline'}</span>
                  </article>
                ))}
              </div>
            ) : <p className="subtitle">No hubs available.</p>}
          </section>
          <section className="card" aria-labelledby="admin-parcels">
            <h2 id="admin-parcels">Shipments</h2>
            {overview.parcels.length ? (
              <div className="parcel-grid">
                {overview.parcels.map((parcel) => (
                  <ParcelCard key={parcel._id} {...parcel} />
                ))}
              </div>
            ) : <p className="subtitle">No shipments booked yet.</p>}
          </section>
        </>
      )}
    </main>
  );
}
