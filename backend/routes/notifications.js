const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Notification = require('../models/Notification');
const User = require('../models/User');

// Create a notification for yourself (handy for testing)
// POST /api/notifications
router.post('/', protect, async (req, res) => {
  const { title, message } = req.body;
  if (!title || !message) {
    return res.status(400).json({ success: false, message: 'Title aur message zaroori hain.' });
  }
  const notification = await Notification.create({ user: req.user._id, title, message });
  res.status(201).json({ success: true, data: notification });
});

// Get my notifications
// PRJ-A65E-0044: Fetch notifications from backend
router.get('/', protect, async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100);
  const unread = notifications.filter((n) => !n.read).length;
  res.json({ success: true, count: notifications.length, unread, data: notifications });
});

// Mark all of my notifications as read
router.patch('/read-all', protect, async (req, res) => {
  const result = await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ success: true, message: 'Sab read ho gaye!', updated: result.modifiedCount });
});

// Mark one notification as read (only your own)
// PRJ-A65E-0045: Mark notifications as read
router.patch('/:id/read', protect, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid notification id.' });
  }
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { read: true },
    { new: true }
  );
  if (!notification) {
    return res.status(404).json({ success: false, message: 'Notification not found.' });
  }
  res.json({ success: true, message: 'Marked as read!', data: notification });
});

// PRJ-A65E-0014: Save user's Expo push token
// POST /api/notifications/token
router.post('/token', protect, async (req, res) => {
  const { pushToken } = req.body;
  if (!pushToken || typeof pushToken !== 'string') {
    return res.status(400).json({ success: false, message: 'pushToken zaroori hai.' });
  }
  await User.findByIdAndUpdate(req.user._id, { pushToken });
  res.json({ success: true, message: 'Push token saved!' });
});

// Remove push token (called on logout so the phone stops getting pushes)
router.delete('/token', protect, async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { pushToken: null });
  res.json({ success: true, message: 'Push token removed.' });
});

module.exports = router;
