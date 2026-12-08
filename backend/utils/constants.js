// Shared business constants (used by schemas, validation middleware and controllers)

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

const VISIT_TYPES = ['in-person', 'video'];

const APPOINTMENT_STATUSES = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];

// Allowed forward-only order for PATCH /appointments/:id/status
const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

const ROLES = ['patient', 'doctor', 'admin'];

module.exports = { TIME_SLOTS, VISIT_TYPES, APPOINTMENT_STATUSES, STATUS_FLOW, ROLES };
