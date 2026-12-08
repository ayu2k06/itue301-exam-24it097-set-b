import { formatDate } from '../utils/helpers.js';

// Colour map for the status pill badge
const STATUS_COLORS = {
  booked: '#2563eb', // blue
  'checked-in': '#0d9488', // teal
  'in-consultation': '#ea580c', // orange
  completed: '#16a34a', // green
  cancelled: '#6b7280', // grey
};

// Presentational component: receives data + onCancel, never calls the API itself.
export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  return (
    <article className="appointment-card">
      <div className="card-top">
        <span className="appt-no">{appointmentNo}</span>
        <span className="status-pill" style={{ backgroundColor: STATUS_COLORS[status] || '#6b7280' }}>
          {status}
        </span>
      </div>

      <h3 className="card-doctor">
        {doctorName}
        {visitType === 'video' && <span className="video-tag">VIDEO</span>}
      </h3>

      <dl className="card-details">
        <div>
          <dt>Date</dt>
          <dd>{formatDate(date)}</dd>
        </div>
        <div>
          <dt>Time slot</dt>
          <dd>{timeSlot}</dd>
        </div>
        <div>
          <dt>Visit type</dt>
          <dd>{visitType}</dd>
        </div>
        <div>
          <dt>Fee</dt>
          <dd>₹{fee}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <button type="button" className="btn btn-danger btn-sm" onClick={() => onCancel(appointmentNo)}>
          Cancel
        </button>
      )}
    </article>
  );
}
