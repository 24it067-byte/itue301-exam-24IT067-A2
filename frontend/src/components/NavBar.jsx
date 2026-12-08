import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  CalendarIcon,
  PulseCrossIcon,
  StethoscopeIcon,
} from './Icons';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) =>
    location.pathname === path ? 'nav-link active' : 'nav-link';

  return (
    <header className="navbar-wrapper">
      <nav className="navbar container" aria-label="Primary Navigation">
        <Link to="/" className="brand">
          <span className="brand-icon" aria-hidden="true">
            <PulseCrossIcon size={20} />
          </span>
          <span className="brand-text">
            Medi<strong>Slot</strong>
            <span className="brand-tagline">Clinic Care</span>
          </span>
        </Link>

        <div className="nav-links">
          <Link to="/" className={isActive('/')}>
            Home / Login
          </Link>

          {token && (
            <>
              <Link to="/book" className={isActive('/book')}>
                <CalendarIcon size={15} />
                Book Appointment
              </Link>
              <Link to="/my-appointments" className={isActive('/my-appointments')}>
                My Appointments
              </Link>
            </>
          )}

          {token && role === 'doctor' && (
            <Link to="/doctor" className={isActive('/doctor')}>
              <StethoscopeIcon size={15} />
              Doctor Panel
            </Link>
          )}
        </div>

        <div className="nav-actions">
          {token && user ? (
            <>
              <span className="user-pill" title={user.email}>
                <span className="user-dot" />
                <span className="user-name-text">{user.name}</span>
                <span className="role-chip">{role}</span>
              </span>
              <button
                type="button"
                className="btn btn-outline-sm"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <Link to="/" className="btn btn-primary-sm">
              Patient Portal
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
