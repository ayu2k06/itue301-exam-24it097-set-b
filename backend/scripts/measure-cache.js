// Measures 3 MISS and 3 HIT response times for GET /api/v1/doctors.
// Usage (backend running + seeded):  npm run measure:cache
// It logs in as the seeded doctor and re-saves a doctor's current availability
// (no data change) to invalidate the cache before every MISS measurement.
require('dotenv').config();

const BASE = process.env.API_URL || `http://localhost:${process.env.PORT || 5000}/api/v1`;
const DOCTOR_EMAIL = process.env.DOCTOR_EMAIL || 'doctor@medislot.com';
const DOCTOR_PASSWORD = process.env.DOCTOR_PASSWORD || 'Doctor@123';

async function timedGetDoctors() {
  const start = performance.now();
  const res = await fetch(`${BASE}/doctors`);
  await res.json();
  return { ms: performance.now() - start, cache: res.headers.get('x-cache') };
}

async function main() {
  const loginRes = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: DOCTOR_EMAIL, password: DOCTOR_PASSWORD }),
  });
  const login = await loginRes.json();
  if (!loginRes.ok) throw new Error(`Doctor login failed: ${login.message}`);
  const token = login.data.token;

  const list = await (await fetch(`${BASE}/doctors`)).json();
  const doctor = list.data[0];

  const miss = [];
  const hit = [];
  for (let i = 0; i < 3; i += 1) {
    // Invalidate: PATCH with the SAME availability value -> cache.del() but no real change
    await fetch(`${BASE}/doctors/${doctor._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ isAvailable: doctor.isAvailable }),
    });
    miss.push(await timedGetDoctors());
    hit.push(await timedGetDoctors());
  }

  const avg = (arr) => arr.reduce((s, r) => s + r.ms, 0) / arr.length;
  console.log('\n| Request | X-Cache | Time (ms) |');
  console.log('|---|---|---|');
  miss.forEach((r, i) => console.log(`| MISS ${i + 1} | ${r.cache} | ${r.ms.toFixed(2)} |`));
  hit.forEach((r, i) => console.log(`| HIT ${i + 1} | ${r.cache} | ${r.ms.toFixed(2)} |`));
  console.log(`| **Average MISS** | | **${avg(miss).toFixed(2)}** |`);
  console.log(`| **Average HIT** | | **${avg(hit).toFixed(2)}** |`);
}

main().catch((err) => {
  console.error('[MEASURE] failed:', err.message);
  process.exitCode = 1;
});
