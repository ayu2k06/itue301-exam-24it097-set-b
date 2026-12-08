const { EventEmitter } = require('events');

// Custom event bus for appointment-related background work (Task 5c).
class AppointmentEvents extends EventEmitter {}

// Export ONE shared instance so every file emits/listens on the same emitter.
const appointmentEvents = new AppointmentEvents();

// An 'error' event with no listener would crash Node, so always handle it.
appointmentEvents.on('error', (err) => {
  console.error(`${new Date().toISOString()} [EVENTS] error: ${err.message}`);
});

module.exports = appointmentEvents;
