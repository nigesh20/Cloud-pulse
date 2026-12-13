const jwt = require('jsonwebtoken');
const { User } = require('../models/User');
const { Instance } = require('../models/Instance');
const { getJwtSecret } = require('../middleware/authMiddleware');

const DEMO_USER = {
  name: 'Demo Engineer',
  email: 'demo@cloudpulse.dev',
  password: 'DemoPassword123!',
};

const DEMO_INSTANCES = [
  {
    name: 'llm-training-h100-01',
    gpuType: 'NVIDIA H100',
    region: 'us-east-1',
    hourlyRate: 4.5,
    status: 'running',
    tags: ['llm', 'training', 'prod'],
  },
  {
    name: 'inference-a100-ap-02',
    gpuType: 'NVIDIA A100',
    region: 'ap-south-1',
    hourlyRate: 2.75,
    status: 'running',
    tags: ['inference', 'api'],
  },
  {
    name: 'eval-t4-eu-03',
    gpuType: 'NVIDIA T4',
    region: 'eu-central-1',
    hourlyRate: 0.55,
    status: 'stopped',
    tags: ['eval', 'staging'],
  },
];

const signToken = (userId) =>
  jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
});

/**
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      const errors = [];
      if (!name) errors.push({ field: 'name', message: 'Name is required' });
      if (!email) errors.push({ field: 'email', message: 'Email is required' });
      if (!password) errors.push({ field: 'password', message: 'Password is required' });
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Email is already registered',
        errors: [{ field: 'email', message: 'An account with this email already exists' }],
      });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
    });

    const token = signToken(user._id);

    return res.status(201).json({
      success: true,
      token,
      user: formatUser(user),
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      const errors = [];
      if (!email) errors.push({ field: 'email', message: 'Email is required' });
      if (!password) errors.push({ field: 'password', message: 'Password is required' });
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(String(password)))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        errors: [],
      });
    }

    const token = signToken(user._id);

    return res.status(200).json({
      success: true,
      token,
      user: formatUser(user),
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/auth/demo
 * Logs into or creates a seeded demo user for quick evaluation.
 */
const demoLogin = async (_req, res, next) => {
  try {
    let user = await User.findOne({ email: DEMO_USER.email });

    if (!user) {
      user = await User.create(DEMO_USER);
    }

    const existingCount = await Instance.countDocuments({ user: user._id });
    if (existingCount === 0) {
      await Instance.insertMany(
        DEMO_INSTANCES.map((inst) => ({
          ...inst,
          user: user._id,
        }))
      );
    }

    const token = signToken(user._id);

    return res.status(200).json({
      success: true,
      token,
      user: formatUser(user),
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  register,
  login,
  demoLogin,
  DEMO_USER,
};
