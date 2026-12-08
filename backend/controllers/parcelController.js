import Customer from '../models/Customer.js';
import Hub from '../models/Hub.js';
import Parcel from '../models/Parcel.js';
import parcelEvents from '../events/parcelEvents.js';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

function computeCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  const multiplier = serviceType === 'express' ? 1.5 : 1;
  return Math.round(base * multiplier);
}

function generateTrackingId() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `SP${Date.now()}${randomDigits}`;
}

async function findParcelByIdOrTracking(id) {
  if (typeof id === 'string' && id.startsWith('SP')) {
    return Parcel.findOne({ trackingId: id });
  }
  return Parcel.findById(id);
}

export const bookParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub does not exist or is not operational',
      });
    }

    const charge = computeCharge(weightKg, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity,
      weightKg,
      serviceType,
      charge,
      status: 'booked',
    });

    const customer = await Customer.findById(req.user.id).select('email').lean();

    res.status(201).json({ success: true, parcel });

    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer?.email || '',
    });
  } catch (err) {
    return next(err);
  }
};

export const getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({ success: true, parcels });
  } catch (err) {
    return next(err);
  }
};

export const getAllParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email');

    return res.status(200).json({ success: true, parcels });
  } catch (err) {
    return next(err);
  }
};

export const cancelParcel = async (req, res, next) => {
  try {
    const parcel = await findParcelByIdOrTracking(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: 'Parcel not found' });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: you can only cancel your own parcel',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only booked parcels can be cancelled',
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    return res.status(200).json({ success: true, parcel });
  } catch (err) {
    return next(err);
  }
};

export const updateParcelStatus = async (req, res, next) => {
  try {
    const parcel = await findParcelByIdOrTracking(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: 'Parcel not found' });
    }

    const currentIndex = FLOW.indexOf(parcel.status);
    if (currentIndex === -1 || currentIndex === FLOW.length - 1) {
      return res.status(400).json({
        success: false,
        message: `Cannot transition parcel from status '${parcel.status}'`,
      });
    }

    const targetStatus = req.body.status || FLOW[currentIndex + 1];
    const newIndex = FLOW.indexOf(targetStatus);

    if (newIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${parcel.status}' to '${targetStatus}'. Allowed next status: '${FLOW[currentIndex + 1]}'`,
      });
    }

    parcel.status = targetStatus;
    await parcel.save();

    return res.status(200).json({ success: true, parcel });
  } catch (err) {
    return next(err);
  }
};
