const mongoose = require('mongoose');

const SKILL_TYPES = ['tailoring', 'carpentry', 'digital literacy', 'farming', 'other'];

const workshopSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  skillType: {
    type: String,
    enum: SKILL_TYPES,
    required: true
  },
  location: { type: String, required: true, trim: true },
  date: { type: Date, required: true },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  maxParticipants: { type: Number, default: 30, min: 1, max: 1000 },
  description: { type: String, trim: true }
}, { timestamps: true });

module.exports = mongoose.model('Workshop', workshopSchema);
module.exports.SKILL_TYPES = SKILL_TYPES;
