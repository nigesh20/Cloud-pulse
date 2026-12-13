const jwt = require('jsonwebtoken');
const { User } = require('../models/User');

const getJwtSecret = () => process.env.JWT_SECRET || 'cloudpulse_dev_jwt_secret';

/**
 * Verify Bearer JWT from Authorization header and attach req.user.
 */
const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized: missing or invalid token',
      errors: [],
    });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized: missing token',
      errors: [],
    });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.id).select('_id name email');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized: user no longer exists',
        errors: [],
      });
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
    };

    return next();
  } catch (_err) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized: invalid or expired token',
      errors: [],
    });
  }
};

module.exports = { protect, getJwtSecret };
