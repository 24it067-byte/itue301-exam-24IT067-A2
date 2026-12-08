import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { SearchIcon } from '../components/Icons';
import {
  cancelAppointment,
  extractApiError,
  fetchMyAppointments,
} from '../services/api';

const STATUS_FILTERS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'booked', label: 'Booked' },
  { value: 'checked-in', label: 'Checked-in' },
  { value: 'in-consultation', label: 'In-consultation' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const VISIT_TYPE_FILTERS = [
  { value: 'all', label: 'All Visit Types' },
  { value: 'in-person', label: 'In-person' },
  { value: 'video', label: 'Video' },
];

export default function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [visitTypeFilter, setVisitTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadAppointments = async () => {
      setLoading(true);
      setError('');
      try {
        const list = await fetchMyAppointments();
        if (isMounted) {
          setAppointments(list);
        }
      } catch (err) {
        if (isMounted) {
          const { message } = extractApiError(
            err,
            'Failed to load your appointments.'
          );
          setError(message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadAppointments();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleCancel = async (appointmentNo) => {
    setError('');
    setActionMessage('');

    const target = appointments.find(
      (item) => item.appointmentNo === appointmentNo
    );
    if (!target) return;

    try {
      const response = await cancelAppointment(target._id);
      const updated = response.appointment;

      setAppointments((prev) =>
        prev.map((item) => (item._id === target._id ? updated : item))
      );
      setActionMessage(`Appointment ${appointmentNo} has been cancelled.`);
    } catch (err) {
      const { message } = extractApiError(err, 'Failed to cancel appointment.');
      setError(message);
    }
  };

  // Combine status, visit type, and text search client-side without extra API calls
  const filteredAppointments = appointments.filter((appt) => {
    const matchesStatus =
      statusFilter === 'all' || appt.status === statusFilter;
    const matchesVisitType =
      visitTypeFilter === 'all' || appt.visitType === visitTypeFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      appt.appointmentNo?.toLowerCase().includes(q) ||
      appt.doctorId?.name?.toLowerCase().includes(q) ||
      appt.doctorId?.specialization?.toLowerCase().includes(q);
    return matchesStatus && matchesVisitType && matchesQuery;
  });

  const upcomingCount = appointments.filter((a) =>
    ['booked', 'checked-in', 'in-consultation'].includes(a.status)
  ).length;
  const completedCount = appointments.filter(
    (a) => a.status === 'completed'
  ).length;
  const videoCount = appointments.filter((a) => a.visitType === 'video').length;

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h1>My Appointments</h1>
          <p className="page-subtitle">
            Track upcoming consultations, filter by status or visit type, and
            manage booked slots.
          </p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + New Booking
        </Link>
      </div>

      {!loading && appointments.length > 0 && (
        <div className="stats-row stats-row-4">
          <div className="stat-card">
            <span className="stat-label">Total Bookings</span>
            <strong className="stat-value">{appointments.length}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Active / Upcoming</span>
            <strong className="stat-value text-blue">{upcomingCount}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Completed Visits</span>
            <strong className="stat-value text-green">{completedCount}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Video Consultations</span>
            <strong className="stat-value text-teal">{videoCount}</strong>
          </div>
        </div>
      )}

      <div className="filters-bar card">
        <div className="filter-group filter-search">
          <label htmlFor="appt-search">Search</label>
          <div className="search-input-wrap compact">
            <SearchIcon size={15} />
            <input
              id="appt-search"
              type="search"
              placeholder="Appointment no or doctor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="filter-group">
          <label htmlFor="status-filter">Status</label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_FILTERS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="visit-type-filter">Visit Type</label>
          <select
            id="visit-type-filter"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            {VISIT_TYPE_FILTERS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-count">
          Showing <strong>{filteredAppointments.length}</strong> of{' '}
          <strong>{appointments.length}</strong>
        </div>
      </div>

      {actionMessage && (
        <div className="alert alert-success" role="status">
          {actionMessage}
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading-state">
          <div className="spinner" />
          <p>Loading your appointments...</p>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="empty-state card">
          <h3>No appointments found</h3>
          <p>
            {appointments.length === 0
              ? 'You have not booked any appointments yet.'
              : 'No appointments match your current filters.'}
          </p>
          {appointments.length === 0 ? (
            <Link to="/book" className="btn btn-primary">
              Book Your First Appointment
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setStatusFilter('all');
                setVisitTypeFilter('all');
                setSearchQuery('');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="appointments-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Assigned Doctor'}
              specialization={appt.doctorId?.specialization || ''}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
