const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const {
  createAppointment,
  getMyAppointments,
  getAllAppointments,
  cancelAppointment,
  updateAppointmentStatus,
} = require('../controllers/appointmentController');

const router = express.Router();

// Every appointment route needs a valid JWT
router.use(authGuard);

router.post('/', authorize('patient'), validateAppointment, createAppointment); // book
router.get('/my', authorize('patient'), getMyAppointments); // my bookings
router.get('/', authorize('doctor', 'admin'), getAllAppointments); // doctor panel list
router.patch('/:id/cancel', cancelAppointment); // owner check happens in the controller (403)
router.patch('/:id/status', authorize('doctor'), updateAppointmentStatus); // next status

module.exports = router;
