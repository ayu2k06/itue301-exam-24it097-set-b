import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { API_URL, apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { STATUS_OPTIONS } from '../utils/helpers.js';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  // The three required states
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Client-side filters (combine, no new API request)
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  const [actionError, setActionError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;

    async function loadAppointments() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`${API_URL}/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.status === 401) {
          // token missing/expired -> log out and go to login
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const body = await response.json();
        if (!ignore) setAppointments(body.data); // data comes from the API, never hardcoded
      } catch {
        if (!ignore) setError('Unable to load your appointments. Please try again.');
      } finally {
        if (!ignore) setLoading(false); // reset loading in finally
      }
    }

    loadAppointments();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate, reloadKey]);

  // Both filters combine on the already-fetched array
  const filtered = appointments.filter(
    (a) => (statusFilter === 'All' || a.status === statusFilter) && (typeFilter === 'All' || a.visitType === typeFilter)
  );

  // AppointmentCard calls onCancel(appointmentNo); the page does the API call
  async function handleCancel(appointmentNo) {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;
    if (!window.confirm(`Cancel appointment ${appointmentNo}?`)) return;

    setActionError('');
    try {
      const res = await apiRequest(`/appointments/${target._id}/cancel`, { method: 'PATCH', token });
      // Update only that appointment from the response (no full re-fetch)
      setAppointments((prev) => prev.map((a) => (a._id === res.data._id ? res.data : a)));
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(err.message);
    }
  }

  return (
    <div className="page">
      <div className="page-header page-header-row">
        <div>
          <h1>My appointments</h1>
          <p className="muted">Track every booking and cancel the ones you no longer need.</p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book new
        </Link>
      </div>

      <div className="filters card">
        <label>
          Status
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          Visit type
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="All">All</option>
            <option value="in-person">in-person</option>
            <option value="video">video</option>
          </select>
        </label>
        <span className="muted filter-count">
          Showing {filtered.length} of {appointments.length}
        </span>
      </div>

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {loading && (
        <div className="loader">
          <span className="spinner" /> Loading your appointments...
        </div>
      )}

      {!loading && error && (
        <div className="alert alert-error">
          {error}{' '}
          <button type="button" className="link-button" onClick={() => setReloadKey((k) => k + 1)}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && appointments.length === 0 && (
        <div className="empty card">
          You have no appointments yet. <Link to="/book">Book your first one</Link>.
        </div>
      )}

      {!loading && !error && appointments.length > 0 && filtered.length === 0 && (
        <div className="empty card">No appointments match these filters.</div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="card-grid">
          {filtered.map((a) => (
            <AppointmentCard
              key={a._id}
              appointmentNo={a.appointmentNo}
              doctorName={a.doctorId?.name ?? 'Unknown doctor'}
              date={a.date}
              timeSlot={a.timeSlot}
              visitType={a.visitType}
              status={a.status}
              fee={a.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
