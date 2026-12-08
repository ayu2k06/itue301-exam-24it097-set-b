import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { TIME_SLOTS, calculateFee, todayInputValue } from '../utils/helpers.js';

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  // Doctor list from GET /api/v1/doctors
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  // Controlled form inputs
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // { type: 'success' | 'error', ... }

  useEffect(() => {
    let ignore = false;
    async function loadDoctors() {
      try {
        const res = await apiRequest('/doctors');
        if (!ignore) setDoctors(res.data);
      } catch (err) {
        if (!ignore) setDoctorsError(err.message);
      } finally {
        if (!ignore) setLoadingDoctors(false);
      }
    }
    loadDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  // Payable fee is DERIVED DURING RENDER from the selected doctor + visit type (no extra state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor ? calculateFee(selectedDoctor.consultationFee, visitType) : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setResult(null);
    setSubmitting(true);
    try {
      const res = await apiRequest('/appointments', {
        method: 'POST',
        token,
        body: { doctorId, date, timeSlot, visitType },
      });
      setResult({ type: 'success', appointmentNo: res.data.appointmentNo, fee: res.data.fee });
      setTimeSlot('');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setResult({ type: 'error', message: err.message }); // e.g. 409 slot already taken
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Book an appointment</h1>
        <p className="muted">Pick a doctor, a date and one of the 8 morning slots.</p>
      </div>

      <section className="card book-card">
        {loadingDoctors ? (
          <div className="loader">Loading doctors...</div>
        ) : doctorsError ? (
          <div className="alert alert-error">Unable to load doctors: {doctorsError}</div>
        ) : (
          <form onSubmit={handleSubmit} className="form">
            <label>
              Doctor
              <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
                <option value="">-- Select a doctor --</option>
                {doctors.map((d) => (
                  <option key={d._id} value={d._id} disabled={!d.isAvailable}>
                    {d.name} - {d.specialization} (₹{d.consultationFee})
                    {!d.isAvailable ? ' - not available' : ''}
                  </option>
                ))}
              </select>
            </label>

            <div className="form-row">
              <label>
                Date
                <input type="date" value={date} min={todayInputValue()} onChange={(e) => setDate(e.target.value)} required />
              </label>

              <label>
                Time slot
                <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} required>
                  <option value="">-- Select a slot --</option>
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <fieldset className="radio-group">
              <legend>Visit type</legend>
              <label className="radio">
                <input
                  type="radio"
                  name="visitType"
                  value="in-person"
                  checked={visitType === 'in-person'}
                  onChange={(e) => setVisitType(e.target.value)}
                />
                In-person
              </label>
              <label className="radio">
                <input
                  type="radio"
                  name="visitType"
                  value="video"
                  checked={visitType === 'video'}
                  onChange={(e) => setVisitType(e.target.value)}
                />
                Video (20% off)
              </label>
            </fieldset>

            <div className="fee-box">
              <span>Payable fee:</span>
              <strong>₹{payableFee}</strong>
            </div>

            {result?.type === 'success' && (
              <div className="alert alert-success">
                Appointment booked! Your appointment number is <strong>{result.appointmentNo}</strong> (fee ₹
                {result.fee}). <Link to="/my-appointments">View my appointments</Link>
              </div>
            )}
            {result?.type === 'error' && <div className="alert alert-error">{result.message}</div>}

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Booking...' : 'Book appointment'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
