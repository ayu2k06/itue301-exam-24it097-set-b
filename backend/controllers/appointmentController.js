const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const asyncHandler = require('../utils/asyncHandler');
const appointmentEvents = require('../events/appointmentEvents');
const { calculateFee } = require('../utils/fee');
const { formatDate } = require('../utils/date');
const { STATUS_FLOW } = require('../utils/constants');

// e.g. MS1765180800123482  ("MS" + timestamp + 3 random digits)
function generateAppointmentNo() {
  const random = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${random}`;
}

// POST /api/v1/appointments  (patient)
// Body was already validated + normalised by validateAppointment middleware.
const createAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  // (a) doctor must exist and be available -> else 400
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    return res.status(400).json({ success: false, message: 'Doctor not found' });
  }
  if (!doctor.isAvailable) {
    return res.status(400).json({ success: false, message: `${doctor.name} is not available for booking` });
  }

  // (b) slot clash: same doctor, same date, same slot, not cancelled -> 409
  const clash = await Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } });
  if (clash) {
    return res.status(409).json({
      success: false,
      message: `${doctor.name} is already booked on ${formatDate(date)} at ${timeSlot}. Please choose another slot.`,
    });
  }

  // (c) fee computed on the server; any fee sent by the client is ignored
  const fee = calculateFee(doctor.consultationFee, visitType);

  // (d) unique appointment number, (e) save
  const appointment = await Appointment.create({
    appointmentNo: generateAppointmentNo(),
    patientId: req.user.id,
    doctorId: doctor._id,
    date,
    timeSlot,
    visitType,
    fee,
  });

  // Background work: fire-and-forget. The 2 s SMS reminder does not delay the 201 below.
  appointmentEvents.emit('appointment-booked', {
    appointmentNo: appointment.appointmentNo,
    doctorName: doctor.name,
    date: appointment.date,
    timeSlot: appointment.timeSlot,
  });

  await appointment.populate('doctorId', 'name specialization');
  return res.status(201).json({ success: true, message: 'Appointment booked successfully', data: appointment });
});

// GET /api/v1/appointments/my  (patient) - newest first
const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1, timeSlot: -1 })
    .populate('doctorId', 'name specialization');

  return res.status(200).json({ success: true, count: appointments.length, data: appointments });
});

// GET /api/v1/appointments  (doctor/admin) - used by the Doctor Panel
const getAllAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find()
    .sort({ date: 1, timeSlot: 1 })
    .limit(200)
    .populate('doctorId', 'name specialization')
    .populate('patientId', 'name phone');

  return res.status(200).json({ success: true, count: appointments.length, data: appointments });
});

// PATCH /api/v1/appointments/:id/cancel  (owner only)
const cancelAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id); // bad id -> CastError -> 400
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  if (appointment.patientId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You can only cancel your own appointments' });
  }

  if (appointment.status !== 'booked') {
    return res.status(400).json({
      success: false,
      message: `Only booked appointments can be cancelled (current status: ${appointment.status})`,
    });
  }

  appointment.status = 'cancelled'; // the slot becomes free for other patients
  await appointment.save();
  await appointment.populate('doctorId', 'name specialization');

  return res.status(200).json({ success: true, message: 'Appointment cancelled', data: appointment });
});

// PATCH /api/v1/appointments/:id/status  (doctor) - forward only, one step at a time
const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const requested = req.body ? req.body.status : undefined;

  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  const currentIndex = STATUS_FLOW.indexOf(appointment.status);
  if (currentIndex === -1) {
    return res.status(400).json({ success: false, message: 'A cancelled appointment cannot change status' });
  }
  if (currentIndex === STATUS_FLOW.length - 1) {
    return res.status(400).json({ success: false, message: 'Appointment is already completed' });
  }

  const nextStatus = STATUS_FLOW[currentIndex + 1];

  // If the client sends a status it must be exactly the next one (no backward or skipped moves)
  if (requested !== undefined && requested !== nextStatus) {
    return res.status(400).json({
      success: false,
      message: `Invalid status change: ${appointment.status} -> ${requested}. The next allowed status is '${nextStatus}'.`,
    });
  }

  appointment.status = nextStatus;
  await appointment.save();
  await appointment.populate([
    { path: 'doctorId', select: 'name specialization' },
    { path: 'patientId', select: 'name phone' },
  ]);

  return res.status(200).json({ success: true, message: `Status updated to ${nextStatus}`, data: appointment });
});

module.exports = {
  createAppointment,
  getMyAppointments,
  getAllAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
