import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Uses <Link> so navigation never reloads the full page
export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const linkClass = (path) => `nav-link${pathname === path ? ' active' : ''}`;

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">+</span> MediSlot
        </Link>

        <nav className="nav-links">
          {!token && (
            <Link to="/" className={linkClass('/')}>
              Login
            </Link>
          )}
          {token && role !== 'doctor' && (
            <>
              <Link to="/book" className={linkClass('/book')}>
                Book Appointment
              </Link>
              <Link to="/my-appointments" className={linkClass('/my-appointments')}>
                My Appointments
              </Link>
            </>
          )}
          {token && role === 'doctor' && (
            <Link to="/doctor" className={linkClass('/doctor')}>
              Doctor Panel
            </Link>
          )}
        </nav>

        {token && (
          <div className="nav-user">
            <span className="nav-user-name">
              {user?.name} <span className="role-chip">{role}</span>
            </span>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
