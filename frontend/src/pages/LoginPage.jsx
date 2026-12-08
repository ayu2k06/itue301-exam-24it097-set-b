import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const homeFor = (role) => (role === 'doctor' ? '/doctor' : '/my-appointments');

export default function LoginPage() {
  const { token, role, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Already logged in -> go to the right home page
  if (token) return <Navigate to={homeFor(role)} replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user =
        mode === 'login'
          ? await login(form.email, form.password)
          : await register({ name: form.name, email: form.email, password: form.password, phone: form.phone });
      navigate(homeFor(user.role), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function switchMode() {
    setMode(mode === 'login' ? 'register' : 'login');
    setError('');
  }

  return (
    <div className="auth-layout">
      <section className="auth-intro">
        <h1>Book your clinic visit in seconds.</h1>
        <p>
          MediSlot replaces the phone-and-register system: no double-booked slots, patients can track every
          appointment, and doctors move patients through the visit.
        </p>
        <div className="demo-box">
          <strong>Demo accounts (after running the seed script)</strong>
          <span>Patient: patient@medislot.com / Patient@123</span>
          <span>Doctor: doctor@medislot.com / Doctor@123</span>
        </div>
      </section>

      <section className="card auth-card">
        <h2>{mode === 'login' ? 'Login' : 'Create patient account'}</h2>

        <form onSubmit={handleSubmit} className="form">
          {mode === 'register' && (
            <label>
              Full name
              <input name="name" value={form.name} onChange={handleChange} required />
            </label>
          )}
          <label>
            Email
            <input type="email" name="email" value={form.email} onChange={handleChange} required />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              minLength={mode === 'register' ? 6 : undefined}
              required
            />
          </label>
          {mode === 'register' && (
            <label>
              Phone (10 digits)
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                pattern="\d{10}"
                title="Exactly 10 digits"
                required
              />
            </label>
          )}

          {error && <div className="alert alert-error">{error}</div>}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Please wait...' : mode === 'login' ? 'Login' : 'Register'}
          </button>
        </form>

        <p className="muted switch-mode">
          {mode === 'login' ? 'New patient?' : 'Already registered?'}{' '}
          <button type="button" className="link-button" onClick={switchMode}>
            {mode === 'login' ? 'Create an account' : 'Login instead'}
          </button>
        </p>
      </section>
    </div>
  );
}
