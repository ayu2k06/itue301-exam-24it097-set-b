const appointmentEvents = require('../events/appointmentEvents');
const { formatDate } = require('../utils/date');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const now = () => new Date().toISOString();

// Simulates sending an SMS reminder through a slow gateway (2 seconds).
// It is async, so the request that emitted the event does NOT wait for it.
async function sendSmsReminder(payload) {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload;
    console.log(
      `${now()} [REMINDER] start -> ${appointmentNo} | ${doctorName} | ${formatDate(date)} ${timeSlot}`
    );

    await sleep(2000); // pretend we are calling an SMS provider

    console.log(`${now()} [REMINDER] done  -> SMS reminder sent for ${appointmentNo}`);
  } catch (err) {
    // Errors in the listener are caught and logged; they never crash the server.
    console.error(`${now()} [REMINDER] failed -> ${err.message}`);
  }
}

// Registered once, when server.js requires this file at start-up.
appointmentEvents.on('appointment-booked', sendSmsReminder);

module.exports = { sendSmsReminder };
