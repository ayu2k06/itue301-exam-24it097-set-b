const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES, APPOINTMENT_STATUSES } = require('../utils/constants');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, 'Appointment number is required'],
      unique: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient is required'],
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor is required'],
    },
    date: {
      type: Date,
      required: [true, 'Appointment date is required'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      enum: { values: TIME_SLOTS, message: `Time slot must be one of: ${TIME_SLOTS.join(', ')}` },
    },
    visitType: {
      type: String,
      enum: { values: VISIT_TYPES, message: 'Visit type must be in-person or video' },
      default: 'in-person',
    },
    fee: {
      type: Number,
      required: [true, 'Fee is required'],
      min: [0, 'Fee cannot be negative'],
    },
    status: {
      type: String,
      enum: { values: APPOINTMENT_STATUSES, message: 'Invalid appointment status' },
      default: 'booked',
    },
  },
  { timestamps: true }
);

// Fast slot-clash lookup: Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } })
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });
// Fast "my appointments, newest first"
appointmentSchema.index({ patientId: 1, date: -1 });

appointmentSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Appointment', appointmentSchema);
