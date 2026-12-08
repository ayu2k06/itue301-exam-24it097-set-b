const Doctor = require('../models/Doctor');
const asyncHandler = require('../utils/asyncHandler');
const { cache, DOCTORS_CACHE_KEY } = require('../utils/cache');

// GET /api/v1/doctors  (public) - cached for 60 s with node-cache
const getDoctors = asyncHandler(async (req, res) => {
  const cached = cache.get(DOCTORS_CACHE_KEY);
  if (cached) {
    res.set('X-Cache', 'HIT'); // served from memory, no MongoDB query
    return res.status(200).json(cached);
  }

  const doctors = await Doctor.find().sort({ name: 1 }).lean();
  const payload = { success: true, count: doctors.length, data: doctors };

  cache.set(DOCTORS_CACHE_KEY, payload);
  res.set('X-Cache', 'MISS'); // served from MongoDB
  return res.status(200).json(payload);
});

// PATCH /api/v1/doctors/:id  (doctor) - toggle isAvailable and invalidate the cache
const updateDoctorAvailability = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id); // invalid id -> CastError -> 400
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }

  const { isAvailable } = req.body || {};
  if (isAvailable === undefined) {
    doctor.isAvailable = !doctor.isAvailable; // plain toggle
  } else if (typeof isAvailable === 'boolean') {
    doctor.isAvailable = isAvailable; // explicit value
  } else {
    return res.status(400).json({ success: false, message: 'isAvailable must be true or false' });
  }

  await doctor.save();

  cache.del(DOCTORS_CACHE_KEY); // next GET /doctors is a MISS and shows the new availability
  console.log(`${new Date().toISOString()} [CACHE] '${DOCTORS_CACHE_KEY}' invalidated`);

  return res.status(200).json({
    success: true,
    message: `${doctor.name} is now ${doctor.isAvailable ? 'available' : 'unavailable'}`,
    data: doctor,
  });
});

module.exports = { getDoctors, updateDoctorAvailability };
