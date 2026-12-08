const ALLOWED_SERVICE_TYPES = ['standard', 'express'];

const validateParcel = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;

  if (!originHubId || typeof originHubId !== 'string' || originHubId.trim() === '') {
    return res.status(400).json({ success: false, message: 'originHubId is required' });
  }

  if (!destinationCity || typeof destinationCity !== 'string' || destinationCity.trim() === '') {
    return res.status(400).json({ success: false, message: 'destinationCity must be a non-empty string' });
  }

  const parsedWeight = typeof weightKg === 'number' ? weightKg : Number(weightKg);
  if (weightKg === undefined || weightKg === null || weightKg === '' || Number.isNaN(parsedWeight)) {
    return res.status(400).json({ success: false, message: 'weightKg must be a valid number' });
  }

  if (parsedWeight < 0.1 || parsedWeight > 30) {
    return res.status(400).json({ success: false, message: 'weightKg must be between 0.1 and 30' });
  }

  if (serviceType !== undefined && !ALLOWED_SERVICE_TYPES.includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: 'serviceType must be either standard or express',
    });
  }

  req.body.weightKg = parsedWeight;
  req.body.destinationCity = destinationCity.trim();
  return next();
};

export default validateParcel;
