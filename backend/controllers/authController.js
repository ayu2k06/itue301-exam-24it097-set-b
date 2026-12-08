const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const SALT_ROUNDS = 10;

// JWT contains id and role, expires in 1 hour
function signToken(user) {
  return jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

// POST /api/v1/auth/register  (public) - always creates a patient
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body || {};

  if (!password || String(password).length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: ['Password is required and must be at least 6 characters'],
    });
  }

  const hashedPassword = await bcrypt.hash(String(password), SALT_ROUNDS);

  // role is forced to 'patient' - any role sent by the client is ignored.
  // Schema validation errors (400) and duplicate email (409) go to errorHandler.
  const user = await User.create({ name, email, password: hashedPassword, phone, role: 'patient' });

  return res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: { token: signToken(user), user: user.toJSON() }, // toJSON removes the password hash
  });
});

// POST /api/v1/auth/login  (public)
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  // String() blocks NoSQL-injection objects such as { "$gt": "" }
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');

  const passwordOk = user ? await bcrypt.compare(String(password), user.password) : false;
  if (!passwordOk) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  return res.status(200).json({
    success: true,
    message: 'Login successful',
    data: { token: signToken(user), user: user.toJSON() },
  });
});

module.exports = { register, login };
