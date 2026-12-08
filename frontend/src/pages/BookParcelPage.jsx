import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadHubs() {
      try {
        const data = await apiRequest('/api/v1/hubs');
        if (!active) return;
        const list = data.hubs || [];
        setHubs(list);
        const firstOp = list.find((h) => h.isOperational) || list[0];
        if (firstOp) {
          setOriginHubId(firstOp._id);
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load hubs');
      } finally {
        if (active) setHubsLoading(false);
      }
    }
    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derived during render from weightKg and serviceType
  const parsedWeight = Number(weightKg);
  const validWeight = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0;
  const baseSubtotal = 50 + 20 * validWeight;
  const estimatedCharge = Math.round(
    baseSubtotal * (serviceType === 'express' ? 1.5 : 1)
  );

  const selectedHub = hubs.find((h) => h._id === originHubId);
  const weightInvalid =
    weightKg !== '' && (Number.isNaN(parsedWeight) || parsedWeight < 0.1 || parsedWeight > 30);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);

    if (!destinationCity.trim()) {
      setError('Destination city is required.');
      return;
    }
    if (weightInvalid || validWeight < 0.1 || validWeight > 30) {
      setError('Weight must be between 0.1 kg and 30 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: Number(weightKg),
          serviceType,
        },
      });
      setBookedParcel(data.parcel);
      setDestinationCity('');
      setWeightKg('1');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Failed to book parcel');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-container">
      <header className="page-header">
        <div>
          <h1>Book a parcel</h1>
          <p className="subtitle">Select an origin hub, enter destination details, and review your live fare estimate.</p>
        </div>
        <Link to="/my-parcels" className="btn-secondary">
          View My Parcels
        </Link>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {bookedParcel && (
        <div className="alert alert-success" role="status">
          <span>
            Parcel booked successfully. Tracking ID: <strong>{bookedParcel.trackingId}</strong> (Charge: ₹{bookedParcel.charge})
          </span>
          <Link to="/my-parcels" className="btn-link">
            Track in My Parcels
          </Link>
        </div>
      )}

      <div className="booking-layout">
        <section className="card">
          <h2 style={{ marginBottom: '1rem' }}>Shipment Details</h2>
          <form onSubmit={handleSubmit} className="form">
            <div className="form-group">
              <label htmlFor="originHubId">
                Origin Hub <span className="required-mark">*</span>
              </label>
              <select
                id="originHubId"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                disabled={hubsLoading}
                required
              >
                {hubs.length === 0 && <option value="">Loading hubs…</option>}
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} — {hub.city} ({hub.pincode})
                    {!hub.isOperational ? ' [Non-Operational]' : ''}
                  </option>
                ))}
              </select>
              {selectedHub && !selectedHub.isOperational && (
                <span className="field-error">
                  This hub is currently non-operational. Booking will be rejected unless you choose an active hub.
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="destinationCity">
                Destination City <span className="required-mark">*</span>
              </label>
              <input
                id="destinationCity"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g. Mumbai"
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label htmlFor="weightKg">
                  Weight (kg) <span className="required-mark">*</span>
                </label>
                <input
                  id="weightKg"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="30"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  required
                />
                <span className={weightInvalid ? 'field-error' : 'field-hint'}>
                  Allowed range: 0.1 kg – 30 kg
                </span>
              </div>

              <div className="form-group">
                <label htmlFor="serviceType">
                  Service Type <span className="required-mark">*</span>
                </label>
                <div className="tier-grid" role="radiogroup" aria-label="Service Type">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={serviceType === 'standard'}
                    className={`tier-option ${serviceType === 'standard' ? 'selected' : ''}`}
                    onClick={() => setServiceType('standard')}
                  >
                    <strong>Standard</strong>
                    <small>1.0x base rate</small>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={serviceType === 'express'}
                    className={`tier-option ${serviceType === 'express' ? 'selected' : ''}`}
                    onClick={() => setServiceType('express')}
                  >
                    <strong>Express</strong>
                    <small>1.5x priority dispatch</small>
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={submitting || hubsLoading || weightInvalid}
            >
              {submitting ? 'Confirming Booking…' : 'Confirm & Book Parcel'}
            </button>
          </form>
        </section>

        <aside className="card charge-summary-card" aria-label="Fare summary">
          <h2>Fare Summary</h2>
          <p className="subtitle" style={{ marginBottom: '1rem' }}>
            Calculated live from weight and service tier.
          </p>

          <ul className="summary-list">
            <li>
              <span>Origin Hub</span>
              <strong>{selectedHub ? selectedHub.city : '—'}</strong>
            </li>
            <li>
              <span>Destination</span>
              <strong>{destinationCity.trim() || '—'}</strong>
            </li>
            <li>
              <span>Base + Weight (₹50 + ₹20/kg)</span>
              <strong>₹{Math.round(baseSubtotal)}</strong>
            </li>
            <li>
              <span>Service Multiplier</span>
              <strong>{serviceType === 'express' ? '1.5x (Express)' : '1.0x (Standard)'}</strong>
            </li>
          </ul>

          <div className="charge-preview" role="status">
            <span>Estimated charge: ₹{estimatedCharge}</span>
            <strong>₹{estimatedCharge}</strong>
          </div>
          <p className="field-hint" style={{ marginBottom: 0 }}>
            Final charge is verified and computed server-side at booking time.
          </p>
        </aside>
      </div>
    </main>
  );
}

export default BookParcelPage;
