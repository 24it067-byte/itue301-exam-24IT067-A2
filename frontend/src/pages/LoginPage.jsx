import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
  VideoIcon,
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { extractApiError, loginUser, registerUser } from '../services/api';

export default function LoginPage() {
  const { user, token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const fillDemoCredentials = (demoRole) => {
    setMode('login');
    setError('');
    if (demoRole === 'doctor') {
      setEmail('doctor@medislot.com');
      setPassword('doctor123');
    } else {
      setEmail('patient@medislot.com');
      setPassword('patient123');
    }
  };

  const validateForm = () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }

    if (!password || password.length < 6) {
      return 'Password must be at least 6 characters.';
    }

    if (mode === 'register') {
      if (!name.trim() || name.trim().length < 2) {
        return 'Please enter your full name.';
      }
      if (!/^\d{10}$/.test(phone.trim())) {
        return 'Phone number must be exactly 10 digits.';
      }
    }

    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      const data =
        mode === 'login'
          ? await loginUser({ email: email.trim(), password })
          : await registerUser({
              name: name.trim(),
              email: email.trim(),
              password,
              phone: phone.trim(),
            });

      login(data.token, data.user);

      if (data.user.role === 'doctor') {
        navigate('/doctor');
      } else {
        navigate('/book');
      }
    } catch (err) {
      const { message } = extractApiError(
        err,
        mode === 'login' ? 'Login failed.' : 'Registration failed.'
      );
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-layout">
      <div className="auth-hero">
        <div className="hero-badge-row">
          <span className="hero-badge">
            <ShieldCheckIcon size={14} /> Verified Outpatient Clinic
          </span>
          <span className="hero-hours-pill">
            <ClockIcon size={14} /> Morning Slots: 09:00 – 12:30
          </span>
        </div>

        <h1>
          Modern Clinic Care,{' '}
          <span className="text-gradient">Booked in Seconds</span>
        </h1>
        <p className="hero-subtitle">
          Schedule in-person clinic visits or discounted video consultations with
          experienced specialists. Live slot locking prevents double bookings and
          issues instant appointment slips.
        </p>

        <div className="hero-highlights">
          <div className="highlight-card">
            <span className="highlight-icon blue">
              <VideoIcon size={18} />
            </span>
            <span className="highlight-metric">20% Off</span>
            <span className="highlight-label">Video Consultations</span>
          </div>
          <div className="highlight-card">
            <span className="highlight-icon teal">
              <CalendarIcon size={18} />
            </span>
            <span className="highlight-metric">Real-Time</span>
            <span className="highlight-label">Slot Availability</span>
          </div>
          <div className="highlight-card">
            <span className="highlight-icon green">
              <StethoscopeIcon size={18} />
            </span>
            <span className="highlight-metric">Live Queue</span>
            <span className="highlight-label">Doctor Status Updates</span>
          </div>
        </div>

        <div className="trust-strip">
          <div className="trust-item">
            <CheckCircleIcon size={15} /> Instant MS Confirmation No
          </div>
          <div className="trust-item">
            <CheckCircleIcon size={15} /> Free Cancellation for Booked Slots
          </div>
          <div className="trust-item">
            <CheckCircleIcon size={15} /> Automated SMS Reminders
          </div>
        </div>
      </div>

      <div className="auth-card">
        {token && user ? (
          <div className="signed-in-box">
            <div className="signed-in-header">
              <span className="status-badge badge-checked-in">Active Session</span>
              <h2>Welcome back, {user.name}</h2>
              <p className="muted-text">
                Signed in as <strong>{role}</strong> ({user.email})
              </p>
            </div>

            <div className="quick-actions-stack">
              <Link to="/book" className="btn btn-primary btn-full">
                Book an Appointment
              </Link>
              <Link to="/my-appointments" className="btn btn-outline btn-full">
                View My Appointments
              </Link>
              {role === 'doctor' && (
                <Link to="/doctor" className="btn btn-teal btn-full">
                  Open Doctor Panel
                </Link>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
                onClick={() => switchMode('login')}
              >
                Patient / Doctor Login
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
                onClick={() => switchMode('register')}
              >
                New Patient Register
              </button>
            </div>

            <h2 className="auth-title">
              {mode === 'login' ? 'Sign in to MediSlot' : 'Create Patient Account'}
            </h2>
            <p className="auth-subtitle">
              {mode === 'login'
                ? 'Access your consultations, slot booking, or doctor queue.'
                : 'Register in seconds to book clinic and video visits.'}
            </p>

            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="form-stack" noValidate>
              {mode === 'register' && (
                <div className="form-group">
                  <label htmlFor="name">Full Name</label>
                  <input
                    id="name"
                    type="text"
                    placeholder="e.g. Ananya Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="email">Email Address</label>
                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>

              {mode === 'register' && (
                <div className="form-group">
                  <label htmlFor="phone">Phone Number (10 digits)</label>
                  <input
                    id="phone"
                    type="tel"
                    placeholder="9876543210"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    disabled={loading}
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={loading}
              >
                {loading
                  ? mode === 'login'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : mode === 'login'
                    ? 'Login to MediSlot'
                    : 'Register & Continue'}
              </button>
            </form>

            {mode === 'login' && (
              <div className="demo-box">
                <span className="demo-label">Quick Demo Access</span>
                <div className="demo-buttons">
                  <button
                    type="button"
                    className="btn btn-outline-sm"
                    onClick={() => fillDemoCredentials('patient')}
                  >
                    Fill Patient Demo
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-sm"
                    onClick={() => fillDemoCredentials('doctor')}
                  >
                    Fill Doctor Demo
                  </button>
                </div>
              </div>
            )}

            <p className="auth-switch-text">
              {mode === 'login' ? (
                <>
                  New to MediSlot?{' '}
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => switchMode('register')}
                  >
                    Create a patient account
                  </button>
                </>
              ) : (
                <>
                  Already registered?{' '}
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => switchMode('login')}
                  >
                    Back to Login
                  </button>
                </>
              )}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
