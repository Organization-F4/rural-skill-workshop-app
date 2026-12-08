const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  workshop: { type: mongoose.Schema.Types.ObjectId, ref: 'Workshop', required: true },
  status: {
    type: String,
    enum: ['registered', 'attended', 'cancelled'],
    default: 'registered'
  }
}, { timestamps: true });

// One registration per user per workshop (also protects against double-tap races)
registrationSchema.index({ user: 1, workshop: 1 }, { unique: true });

module.exports = mongoose.model('Registration', registrationSchema);
