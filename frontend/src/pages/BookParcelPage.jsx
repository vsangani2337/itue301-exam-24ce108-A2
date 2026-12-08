import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  const estimatedCharge = Math.round(
    (50 + 20 * validWeight) * (serviceType === 'express' ? 1.5 : 1)
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const data = await apiRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId,
          destinationCity,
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
      <header className="page-heading">
        <h1>Book a parcel</h1>
        <p className="subtitle">Choose an origin hub and enter your shipment details.</p>
      </header>
      <section className="card booking-card">

        {error && <div className="alert alert-error">{error}</div>}
        {bookedParcel && (
          <div className="alert alert-success">
            Parcel booked successfully! Tracking ID:{' '}
            <strong>{bookedParcel.trackingId}</strong> (Charge: ₹{bookedParcel.charge})
          </div>
        )}

        <form onSubmit={handleSubmit} className="form booking-form">
          <div className="form-group">
            <label htmlFor="originHubId">Origin Hub</label>
            <select
              id="originHubId"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              disabled={hubsLoading}
              required
            >
              {hubs.length === 0 && <option value="">Loading hubs...</option>}
              {hubs.map((hub) => (
                <option key={hub._id} value={hub._id}>
                  {hub.name} — {hub.city} ({hub.pincode})
                  {!hub.isOperational ? ' [Non-Operational]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="destinationCity">Destination City</label>
            <input
              id="destinationCity"
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Mumbai"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="weightKg">Weight (kg)</label>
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
          </div>

          <div className="form-group">
            <label htmlFor="serviceType">Service Type</label>
            <select
              id="serviceType"
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
            >
              <option value="standard">Standard</option>
              <option value="express">Express (1.5x)</option>
            </select>
          </div>

          <div className="charge-preview" role="status">
            <span>Estimated charge</span>
            <strong>₹{estimatedCharge}</strong>
          </div>

          <button type="submit" className="btn-primary" disabled={submitting || hubsLoading}>
            {submitting ? 'Booking...' : 'Book Parcel'}
          </button>
        </form>
      </section>
    </main>
  );
}

export default BookParcelPage;
