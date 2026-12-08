import Customer from '../models/Customer.js';

export const listUsers = async (req, res, next) => {
  try {
    const users = await Customer.find()
      .select('name email phone role createdAt')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, users });
  } catch (err) {
    return next(err);
  }
};
