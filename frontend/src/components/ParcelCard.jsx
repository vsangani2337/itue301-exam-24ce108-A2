import React from 'react';

const STATUS_COLORS = {
  booked: '#2563eb',
  'in-transit': '#d97706',
  'out-for-delivery': '#7c3aed',
  delivered: '#16a34a',
  cancelled: '#6b7280',
};

const PROGRESS_WIDTH = {
  booked: '25%',
  'in-transit': '50%',
  'out-for-delivery': '75%',
  delivered: '100%',
  cancelled: '100%',
};

function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const badgeColor = STATUS_COLORS[status] || '#6b7280';
  const progressWidth = PROGRESS_WIDTH[status] || '25%';

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <span className="tracking-id">{trackingId}</span>
        <div className="parcel-badges">
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
          <span className="status-pill" style={{ backgroundColor: badgeColor }}>
            {status}
          </span>
        </div>
      </div>

      <div className="parcel-destination">
        <span>Destination</span>
        <h3>{destinationCity}</h3>
      </div>

      <div className="parcel-progress" aria-hidden="true">
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: progressWidth, backgroundColor: badgeColor }}
          />
        </div>
        <div className="progress-labels">
          <span>Booked</span>
          <span>Transit</span>
          <span>Out</span>
          <span>{status === 'cancelled' ? 'Cancelled' : 'Delivered'}</span>
        </div>
      </div>

      <dl className="parcel-details">
        <div>
          <dt>Weight</dt>
          <dd>{weightKg} kg</dd>
        </div>
        <div>
          <dt>Service</dt>
          <dd>{serviceType}</dd>
        </div>
        <div>
          <dt>Charge</dt>
          <dd>₹{charge}</dd>
        </div>
      </dl>

      {status === 'booked' && onCancel && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn-danger btn-sm"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}

export default ParcelCard;
