const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  location: user.location,
  phone: user.phone,
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// @desc    Register
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  const { name, email, password, location, phone, organizerCode } = req.body;
  const role = req.body.role === 'organizer' ? 'organizer' : 'participant';

  if (!name || !email || !password || !location) {
    return res.status(400).json({ success: false, message: 'Name, email, password aur location zaroori hain.' });
  }
  if (!EMAIL_RE.test(String(email).trim())) {
    return res.status(400).json({ success: false, message: 'Email sahi format mein daalo.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ success: false, message: 'Password kam se kam 6 characters ka hona chahiye.' });
  }
  if (phone && !/^\+?[0-9]{10,13}$/.test(String(phone).replace(/[\s-]/g, ''))) {
    return res.status(400).json({ success: false, message: 'Phone number sahi nahi hai (10-13 digits).' });
  }

  // Optional gate: if ORGANIZER_CODE is set in .env, organizer signup needs that code
  if (role === 'organizer' && process.env.ORGANIZER_CODE && organizerCode !== process.env.ORGANIZER_CODE) {
    return res.status(403).json({ success: false, message: 'Organizer code galat hai.' });
  }

  const existingUser = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (existingUser) {
    return res.status(400).json({ success: false, message: 'Email already registered.' });
  }

  const user = await User.create({
    name, email, password, role, location,
    phone: phone ? String(phone).replace(/[\s-]/g, '') : null,
  });
  const token = generateToken(user._id);

  res.status(201).json({ success: true, token, user: publicUser(user) });
};

// @desc    Login
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide email and password.' });
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  const token = generateToken(user._id);
  res.status(200).json({ success: true, token, user: publicUser(user) });
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  res.status(200).json({ success: true, user: publicUser(req.user) });
};

module.exports = { register, login, getMe };
