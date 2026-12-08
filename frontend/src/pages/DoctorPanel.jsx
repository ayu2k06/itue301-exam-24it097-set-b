import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL, apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate } from '../utils/helpers.js';

// This page is lazy-loaded (React.lazy + Suspense in App.jsx) -> separate JS chunk.
const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

export default function DoctorPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [cacheStatus, setCacheStatus] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleAuthError = useCallback(
    (err) => {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return true;
      }
      return false;
    },
    [logout, navigate]
  );

  // Raw fetch here so we can show the X-Cache header (HIT / MISS) in the UI
  const loadDoctors = useCallback(async () => {
    const res = await fetch(`${API_URL}/doctors`);
    const body = await res.json();
    setCacheStatus(res.headers.get('X-Cache') || '');
    setDoctors(body.data || []);
  }, []);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const [, appts] = await Promise.all([loadDoctors(), apiRequest('/appointments', { token })]);
        if (!ignore) setAppointments(appts.data);
      } catch (err) {
        if (!handleAuthError(err) && !ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [token, loadDoctors, handleAuthError]);

  async function toggleAvailability(doctor) {
    setMessage('');
    try {
      const res = await apiRequest(`/doctors/${doctor._id}`, {
        method: 'PATCH',
        token,
        body: { isAvailable: !doctor.isAvailable },
      });
      setMessage(res.message);
      await loadDoctors(); // cache was invalidated -> this request shows X-Cache: MISS
    } catch (err) {
      if (!handleAuthError(err)) setMessage(err.message);
    }
  }

  async function moveToNextStatus(appointment) {
    setMessage('');
    try {
      const res = await apiRequest(`/appointments/${appointment._id}/status`, {
        method: 'PATCH',
        token,
        body: { status: NEXT_STATUS[appointment.status] },
      });
      setAppointments((prev) => prev.map((a) => (a._id === res.data._id ? res.data : a)));
      setMessage(`${res.data.appointmentNo}: ${res.message}`);
    } catch (err) {
      if (!handleAuthError(err)) setMessage(err.message);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p className="muted">Welcome, {user?.name}. Manage availability and move patients through the visit.</p>
      </div>

      {message && <div className="alert alert-info">{message}</div>}
      {loading && <div className="loader">Loading panel data...</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && (
        <>
          <section className="card">
            <div className="section-title">
              <h2>Doctor availability</h2>
              {cacheStatus && <span className={`cache-chip cache-${cacheStatus.toLowerCase()}`}>X-Cache: {cacheStatus}</span>}
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Specialization</th>
                  <th>Fee</th>
                  <th>Available</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {doctors.map((d) => (
                  <tr key={d._id}>
                    <td>{d.name}</td>
                    <td>{d.specialization}</td>
                    <td>₹{d.consultationFee}</td>
                    <td>{d.isAvailable ? 'Yes' : 'No'}</td>
                    <td>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleAvailability(d)}>
                        {d.isAvailable ? 'Mark unavailable' : 'Mark available'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="card">
            <div className="section-title">
              <h2>Status updates</h2>
              <span className="muted">booked → checked-in → in-consultation → completed</span>
            </div>
            {appointments.length === 0 ? (
              <p className="muted">No appointments yet. Status updates will appear here.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>No.</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Slot</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((a) => (
                    <tr key={a._id}>
                      <td className="mono">{a.appointmentNo}</td>
                      <td>{a.patientId?.name ?? '-'}</td>
                      <td>{a.doctorId?.name ?? '-'}</td>
                      <td>{formatDate(a.date)}</td>
                      <td>{a.timeSlot}</td>
                      <td>{a.visitType}</td>
                      <td>{a.status}</td>
                      <td>
                        {NEXT_STATUS[a.status] && (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => moveToNextStatus(a)}>
                            Move to {NEXT_STATUS[a.status]}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  );
}
