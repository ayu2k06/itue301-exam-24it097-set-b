const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES } = require('../utils/constants');
const { toUtcMidnight, todayUtcMidnight } = require('../utils/date');

// Validates the POST /appointments body and returns 400 BEFORE any database call.
function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};
  const errors = [];

  // doctorId: must be a real 24-char hex ObjectId (checked without touching the DB).
  // isObjectIdOrHexString is stricter than isValidObjectId (which also accepts any 12-char string).
  if (!doctorId) {
    errors.push('doctorId is required');
  } else if (!mongoose.isObjectIdOrHexString(doctorId)) {
    errors.push('doctorId must be a valid ObjectId');
  }

  // date: valid YYYY-MM-DD and not in the past
  let appointmentDate = null;
  if (!date) {
    errors.push('date is required (YYYY-MM-DD)');
  } else {
    appointmentDate = toUtcMidnight(date);
    if (!appointmentDate) {
      errors.push('date must be a valid date in YYYY-MM-DD format');
    } else if (appointmentDate < todayUtcMidnight()) {
      errors.push('date cannot be in the past');
    }
  }

  // timeSlot: one of the 8 allowed slots
  if (!timeSlot) {
    errors.push('timeSlot is required');
  } else if (!TIME_SLOTS.includes(timeSlot)) {
    errors.push(`timeSlot must be one of: ${TIME_SLOTS.join(', ')}`);
  }

  // visitType: optional (defaults to in-person) but must be allowed if sent
  if (visitType !== undefined && !VISIT_TYPES.includes(visitType)) {
    errors.push('visitType must be in-person or video');
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  // Hand clean values to the controller
  req.body.date = appointmentDate; // stored at midnight UTC
  req.body.visitType = visitType || 'in-person';
  return next();
}

module.exports = validateAppointment;
