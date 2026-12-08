const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { getDoctors, updateDoctorAvailability } = require('../controllers/doctorController');

const router = express.Router();

router.get('/', getDoctors); // public, cached
router.patch('/:id', authGuard, authorize('doctor'), updateDoctorAvailability); // doctor only

module.exports = router;
