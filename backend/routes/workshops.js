const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');
const Workshop = require('../models/Workshop');
const Registration = require('../models/Registration');
const sendNotification = require('../utils/sendNotification');
const { sendEmail } = require('../utils/emailService');
const { sendSMS } = require('../utils/smsService');

const { SKILL_TYPES } = Workshop;
const EDITABLE_FIELDS = ['title', 'skillType', 'location', 'date', 'maxParticipants', 'description'];
const ACTIVE = { $ne: 'cancelled' };

// ---------- helpers ----------

// Escape user text before using it in a RegExp (stops invalid-regex 500s and ReDoS)
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const pick = (body, fields) =>
  fields.reduce((acc, f) => (body[f] !== undefined ? { ...acc, [f]: body[f] } : acc), {});

// Returns an error message, or null when the workshop data is valid
const validateWorkshop = (data, { partial = false } = {}) => {
  if (!partial || data.title !== undefined) {
    if (!data.title || !String(data.title).trim()) return 'Title zaroori hai.';
  }
  if (!partial || data.location !== undefined) {
    if (!data.location || !String(data.location).trim()) return 'Location zaroori hai.';
  }
  if (!partial || data.skillType !== undefined) {
    if (!SKILL_TYPES.includes(data.skillType)) return `Skill type in mein se ho: ${SKILL_TYPES.join(', ')}.`;
  }
  if (!partial || data.date !== undefined) {
    const d = new Date(data.date);
    if (!data.date || Number.isNaN(d.getTime())) return 'Date sahi format (YYYY-MM-DD) mein daalo.';
    if (d < startOfToday()) return 'Workshop ki date past mein nahi ho sakti.';
  }
  if (data.maxParticipants !== undefined && data.maxParticipants !== '') {
    const n = Number(data.maxParticipants);
    if (!Number.isInteger(n) || n < 1 || n > 1000) return 'Max participants 1 se 1000 ke beech hona chahiye.';
  }
  return null;
};

// Map of workshopId -> number of active (not cancelled) registrations
const countRegistrations = async (workshopIds) => {
  const rows = await Registration.aggregate([
    { $match: { workshop: { $in: workshopIds }, status: ACTIVE } },
    { $group: { _id: '$workshop', count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.count]));
};

const withCounts = async (workshops) => {
  const counts = await countRegistrations(workshops.map((w) => w._id));
  return workshops.map((w) => {
    const registeredCount = counts[String(w._id)] || 0;
    return {
      ...w.toObject(),
      registeredCount,
      seatsLeft: Math.max((w.maxParticipants || 0) - registeredCount, 0),
    };
  });
};

// Loads the workshop and checks that the logged-in organizer owns it
const loadOwnWorkshop = async (req, res) => {
  if (!isValidId(req.params.id)) {
    res.status(400).json({ success: false, message: 'Invalid workshop id.' });
    return null;
  }
  const workshop = await Workshop.findById(req.params.id);
  if (!workshop) {
    res.status(404).json({ success: false, message: 'Workshop not found.' });
    return null;
  }
  if (String(workshop.organizer) !== String(req.user._id)) {
    res.status(403).json({ success: false, message: 'Yeh workshop aapka nahi hai.' });
    return null;
  }
  return workshop;
};

const notifyParticipants = async (workshopId, title, message) => {
  const regs = await Registration.find({ workshop: workshopId, status: ACTIVE }).populate('user');
  await Promise.all(regs.map((r) => sendNotification(r.user, title, message)));
  return regs;
};

// ---------- public ----------

// GET /api/workshops?search=&skillType=&upcoming=true
router.get('/', async (req, res) => {
  const { search, skillType, upcoming } = req.query;
  const query = {};
  if (typeof search === 'string' && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim().slice(0, 100)), 'i');
    query.$or = [{ title: regex }, { skillType: regex }, { location: regex }];
  }
  if (skillType && SKILL_TYPES.includes(skillType)) query.skillType = skillType;
  if (upcoming === 'true') query.date = { $gte: startOfToday() };

  const workshops = await Workshop.find(query).populate('organizer', 'name email').sort({ date: 1 });
  const data = await withCounts(workshops);
  res.json({ success: true, count: data.length, data });
});

// ---------- organizer ----------

// Create workshop
router.post('/', protect, authorize('organizer'), async (req, res) => {
  const data = pick(req.body, EDITABLE_FIELDS);
  const error = validateWorkshop(data);
  if (error) return res.status(400).json({ success: false, message: error });
  if (data.maxParticipants === '') delete data.maxParticipants;

  const workshop = await Workshop.create({ ...data, organizer: req.user._id });
  res.status(201).json({ success: true, data: workshop });
});

// Organizer's own workshops (with registration counts)
router.get('/my', protect, authorize('organizer'), async (req, res) => {
  const workshops = await Workshop.find({ organizer: req.user._id }).sort({ date: 1 });
  const data = await withCounts(workshops);
  res.json({ success: true, count: data.length, data });
});

// ---------- participant ----------

// Participant's own registrations
router.get('/my-registrations', protect, async (req, res) => {
  const regs = await Registration.find({ user: req.user._id, status: ACTIVE })
    .populate({ path: 'workshop', populate: { path: 'organizer', select: 'name' } })
    .sort({ createdAt: -1 });
  const data = regs.filter((r) => r.workshop); // skip registrations of deleted workshops
  res.json({ success: true, count: data.length, data });
});

// Cancel a registration + SMS (PRJ-A65E-0060)
// Allowed for the participant who registered, or the organizer of that workshop.
router.delete('/registrations/:regId', protect, async (req, res) => {
  if (!isValidId(req.params.regId)) {
    return res.status(400).json({ success: false, message: 'Invalid registration id.' });
  }
  const registration = await Registration.findById(req.params.regId)
    .populate('user', 'name email phone pushToken')
    .populate('workshop', 'title organizer date');
  if (!registration) return res.status(404).json({ success: false, message: 'Registration not found.' });

  const isOwner = String(registration.user?._id) === String(req.user._id);
  const isWorkshopOrganizer = String(registration.workshop?.organizer) === String(req.user._id);
  if (!isOwner && !isWorkshopOrganizer) {
    return res.status(403).json({ success: false, message: 'Aap yeh registration cancel nahi kar sakte.' });
  }

  await Registration.findByIdAndDelete(req.params.regId);

  const title = registration.workshop?.title || 'workshop';
  sendSMS({
    to: registration.user?.phone,
    message: `Aapki "${title}" workshop registration cancel ho gayi hai.`,
  }).catch(() => {});
  sendNotification(registration.user, 'Registration Cancelled', `"${title}" ki registration cancel ho gayi.`);

  res.json({ success: true, message: 'Registration cancelled.' });
});

// Mark attendance (organizer of that workshop only)
router.patch('/registrations/:regId/attendance', protect, authorize('organizer'), async (req, res) => {
  if (!isValidId(req.params.regId)) {
    return res.status(400).json({ success: false, message: 'Invalid registration id.' });
  }
  const status = req.body.status || 'attended';
  if (!['registered', 'attended'].includes(status)) {
    return res.status(400).json({ success: false, message: "Status 'registered' ya 'attended' hona chahiye." });
  }
  const registration = await Registration.findById(req.params.regId).populate('workshop', 'organizer');
  if (!registration) return res.status(404).json({ success: false, message: 'Registration not found.' });
  if (String(registration.workshop?.organizer) !== String(req.user._id)) {
    return res.status(403).json({ success: false, message: 'Yeh workshop aapka nahi hai.' });
  }
  registration.status = status;
  await registration.save();
  res.json({ success: true, message: 'Attendance updated!', data: registration });
});

// ---------- by id (keep these last so /my etc. match first) ----------

// Single workshop. Logged-in users also get their own registration (if any).
router.get('/:id', optionalAuth, async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid workshop id.' });
  }
  const workshop = await Workshop.findById(req.params.id).populate('organizer', 'name email');
  if (!workshop) return res.status(404).json({ success: false, message: 'Workshop not found.' });

  const [data] = await withCounts([workshop]);
  data.myRegistration = req.user
    ? await Registration.findOne({ user: req.user._id, workshop: workshop._id, status: ACTIVE })
    : null;
  res.json({ success: true, data });
});

// Register for a workshop + email + notification (PRJ-A65E-0047)
router.post('/:id/register', protect, authorize('participant'), async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid workshop id.' });
  }
  const workshop = await Workshop.findById(req.params.id);
  if (!workshop) return res.status(404).json({ success: false, message: 'Workshop not found.' });

  if (new Date(workshop.date) < startOfToday()) {
    return res.status(400).json({ success: false, message: 'Yeh workshop ho chuka hai, registration band hai.' });
  }
  const existing = await Registration.findOne({ user: req.user._id, workshop: workshop._id });
  if (existing) return res.status(400).json({ success: false, message: 'Already registered for this workshop.' });

  const taken = await Registration.countDocuments({ workshop: workshop._id, status: ACTIVE });
  if (taken >= workshop.maxParticipants) {
    return res.status(400).json({ success: false, message: 'Workshop full hai, seats khatam.' });
  }

  let registration;
  try {
    registration = await Registration.create({ user: req.user._id, workshop: workshop._id });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'Already registered for this workshop.' });
    }
    throw err;
  }

  // Fire-and-forget: email + in-app/push notification
  sendEmail({
    to: req.user.email,
    subject: `Registered: ${workshop.title}`,
    text: `Hi ${req.user.name}, aap "${workshop.title}" workshop ke liye register ho gaye hain. Date: ${new Date(workshop.date).toLocaleDateString('en-IN')}, Location: ${workshop.location}.`,
  }).catch(() => {});
  sendNotification(req.user, 'Registration Confirmed', `Aap "${workshop.title}" ke liye register ho gaye!`);

  res.status(201).json({ success: true, message: 'Registered successfully!', data: registration });
});

// Registrations for a workshop (its organizer only)
router.get('/:id/registrations', protect, authorize('organizer'), async (req, res) => {
  const workshop = await loadOwnWorkshop(req, res);
  if (!workshop) return;
  const registrations = await Registration.find({ workshop: workshop._id, status: ACTIVE })
    .populate('user', 'name email location phone')
    .sort({ createdAt: 1 });
  res.json({ success: true, count: registrations.length, data: registrations });
});

// Attendance summary (PRJ-A65E-0034/0035)
router.get('/:id/attendance-summary', protect, authorize('organizer'), async (req, res) => {
  const workshop = await loadOwnWorkshop(req, res);
  if (!workshop) return;
  const registrations = await Registration.find({ workshop: workshop._id, status: ACTIVE });
  const total = registrations.length;
  const attended = registrations.filter((r) => r.status === 'attended').length;
  const notAttended = total - attended;
  const attendanceRate = total > 0 ? Math.round((attended / total) * 100) : 0;
  res.json({
    success: true,
    data: { total, attended, notAttended, attendanceRate, maxParticipants: workshop.maxParticipants },
  });
});

// Edit workshop (PRJ-A65E-0012)
router.put('/:id', protect, authorize('organizer'), async (req, res) => {
  const workshop = await loadOwnWorkshop(req, res);
  if (!workshop) return;

  const updates = pick(req.body, EDITABLE_FIELDS);
  const error = validateWorkshop(updates, { partial: true });
  if (error) return res.status(400).json({ success: false, message: error });

  if (updates.maxParticipants !== undefined && updates.maxParticipants !== '') {
    const taken = await Registration.countDocuments({ workshop: workshop._id, status: ACTIVE });
    if (Number(updates.maxParticipants) < taken) {
      return res.status(400).json({
        success: false,
        message: `Already ${taken} log registered hain, max participants usse kam nahi ho sakta.`,
      });
    }
  } else {
    delete updates.maxParticipants;
  }

  const updated = await Workshop.findByIdAndUpdate(workshop._id, updates, { new: true, runValidators: true });
  notifyParticipants(workshop._id, 'Workshop Updated', `"${updated.title}" ki details update hui hain. Ek baar check kar lo.`)
    .catch(() => {});
  res.json({ success: true, message: 'Workshop updated!', data: updated });
});

// Delete workshop (PRJ-A65E-0013)
router.delete('/:id', protect, authorize('organizer'), async (req, res) => {
  const workshop = await loadOwnWorkshop(req, res);
  if (!workshop) return;

  // Tell registered people before their registrations are removed
  await notifyParticipants(workshop._id, 'Workshop Cancelled', `"${workshop.title}" workshop cancel ho gaya hai.`)
    .catch(() => {});
  await Registration.deleteMany({ workshop: workshop._id });
  await Workshop.findByIdAndDelete(workshop._id);
  res.json({ success: true, message: 'Workshop deleted!' });
});

module.exports = router;
