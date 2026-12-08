// Seed script: node scripts/seed.js   (or npm run seed)
// Creates/updates 5 doctors (one with isAvailable:false) and 3 demo login accounts.
// Safe to run more than once (upserts, so existing ids stay the same).
require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Appointment = require('../models/Appointment');

const doctors = [
  { name: 'Dr. Ananya Mehta', specialization: 'Cardiology', consultationFee: 800, isAvailable: true },
  { name: 'Dr. Rohan Shah', specialization: 'Dermatology', consultationFee: 500, isAvailable: true },
  { name: 'Dr. Kavita Iyer', specialization: 'Pediatrics', consultationFee: 600, isAvailable: false },
  { name: 'Dr. Vikram Patel', specialization: 'Orthopedics', consultationFee: 1000, isAvailable: true },
  { name: 'Dr. Neha Desai', specialization: 'General Medicine', consultationFee: 350, isAvailable: true },
];

// The doctor login account is created with role 'doctor' directly in the DB
// (the public register endpoint can only ever create patients).
const users = [
  { name: 'Dr. Ananya Mehta', email: 'doctor@medislot.com', password: 'Doctor@123', phone: '9876500001', role: 'doctor' },
  { name: 'Aarav Patient', email: 'patient@medislot.com', password: 'Patient@123', phone: '9876500002', role: 'patient' },
  { name: 'Clinic Admin', email: 'admin@medislot.com', password: 'Admin@123', phone: '9876500003', role: 'admin' },
];

async function seed() {
  await connectDB(process.env.MONGO_URI);

  for (const doc of doctors) {
    await Doctor.findOneAndUpdate({ name: doc.name }, doc, { upsert: true, new: true, runValidators: true });
  }
  console.log(`[SEED] ${doctors.length} doctors ready`);

  for (const u of users) {
    const password = await bcrypt.hash(u.password, 10);
    await User.findOneAndUpdate(
      { email: u.email },
      { ...u, password },
      { upsert: true, new: true, runValidators: true }
    );
  }
  console.log('[SEED] demo users ready:');
  users.forEach((u) => console.log(`        ${u.role.padEnd(8)} ${u.email} / ${u.password}`));

  // Make sure the compound indexes exist
  await Appointment.syncIndexes();
  console.log('[SEED] Appointment indexes synced');
}

seed()
  .catch((err) => {
    console.error('[SEED] failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
