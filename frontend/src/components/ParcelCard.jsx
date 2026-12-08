import React from 'react';

const STATUS_COLORS = {
  booked: '#2563eb',
  'in-transit': '#d97706',
  'out-for-delivery': '#7c3aed',
  delivered: '#16a34a',
  cancelled: '#6b7280',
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

  return (
    <div className="parcel-card">
      <div className="parcel-card-header">
        <span className="tracking-id">{trackingId}</span>
        <div className="parcel-badges">
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
          <span className="status-pill parcel-status" style={{ '--status-color': badgeColor }}>
            {status.replaceAll('-', ' ')}
          </span>
        </div>
      </div>

      <div className="parcel-destination">
        <span>Destination</span>
        <h2>{destinationCity}</h2>
      </div>
      <dl className="parcel-details">
        <div><dt>Weight</dt><dd>{weightKg} kg</dd></div>
        <div><dt>Service</dt><dd>{serviceType}</dd></div>
        <div><dt>Charge</dt><dd>₹{charge}</dd></div>
      </dl>

      {status === 'booked' && onCancel && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn-danger"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

export default ParcelCard;
