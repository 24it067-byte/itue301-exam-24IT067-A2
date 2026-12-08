import { useEffect, useState } from 'react';
import { SearchIcon, VideoIcon } from '../components/Icons';
import {
  extractApiError,
  fetchAllAppointments,
  fetchDoctors,
  updateAppointmentStatus,
  updateDoctorAvailability,
} from '../services/api';

const NEXT_STATUS_ACTION = {
  booked: { next: 'checked-in', label: 'Mark Checked-in' },
  'checked-in': { next: 'in-consultation', label: 'Start Consultation' },
  'in-consultation': { next: 'completed', label: 'Mark Completed' },
};

const WORKFLOW_STEPS = ['booked', 'checked-in', 'in-consultation', 'completed'];

const formatDateDDMMYYYY = (dateValue) => {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

export default function DoctorPanel() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [cacheHeader, setCacheHeader] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const [queueSearch, setQueueSearch] = useState('');
  const [queueStatus, setQueueStatus] = useState('all');
  const [queueDoctor, setQueueDoctor] = useState('all');

  const loadDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const [appointmentList, doctorResult] = await Promise.all([
        fetchAllAppointments(),
        fetchDoctors(),
      ]);
      setAppointments(appointmentList);
      setDoctors(doctorResult.doctors);
      setCacheHeader(doctorResult.cacheStatus);
    } catch (err) {
      const { message } = extractApiError(
        err,
        'Failed to load doctor dashboard data.'
      );
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleAdvanceStatus = async (appointment, nextStatus) => {
    setError('');
    setNotice('');
    setUpdatingId(appointment._id);

    try {
      const response = await updateAppointmentStatus(appointment._id, nextStatus);
      const updated = response.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item._id === appointment._id ? updated : item))
      );
      setNotice(
        `Appointment ${appointment.appointmentNo} moved to "${nextStatus}".`
      );
    } catch (err) {
      const { message } = extractApiError(
        err,
        'Could not update appointment status.'
      );
      setError(message);
    } finally {
      setUpdatingId('');
    }
  };

  const handleToggleAvailability = async (doctor) => {
    setError('');
    setNotice('');
    setUpdatingId(doctor._id);

    try {
      const nextAvailability = !doctor.isAvailable;
      await updateDoctorAvailability(doctor._id, nextAvailability);
      const { doctors: refreshed, cacheStatus } = await fetchDoctors();
      setDoctors(refreshed);
      setCacheHeader(cacheStatus);
      setNotice(
        `${doctor.name} marked as ${
          nextAvailability ? 'Available' : 'Unavailable'
        }.`
      );
    } catch (err) {
      const { message } = extractApiError(
        err,
        'Could not update doctor availability.'
      );
      setError(message);
    } finally {
      setUpdatingId('');
    }
  };

  const bookedCount = appointments.filter((a) => a.status === 'booked').length;
  const activeCount = appointments.filter((a) =>
    ['checked-in', 'in-consultation'].includes(a.status)
  ).length;
  const completedCount = appointments.filter(
    (a) => a.status === 'completed'
  ).length;
  const availableDoctorsCount = doctors.filter((d) => d.isAvailable).length;

  const filteredAppointments = appointments.filter((appt) => {
    const matchesStatus =
      queueStatus === 'all' || appt.status === queueStatus;
    const matchesDoctor =
      queueDoctor === 'all' || appt.doctorId?._id === queueDoctor;
    const q = queueSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      appt.appointmentNo?.toLowerCase().includes(q) ||
      appt.patientId?.name?.toLowerCase().includes(q) ||
      appt.doctorId?.name?.toLowerCase().includes(q);
    return matchesStatus && matchesDoctor && matchesSearch;
  });

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h1>Doctor Dashboard</h1>
          <p className="page-subtitle">
            Manage patient check-ins, consultation progress, and clinic
            specialist availability.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          onClick={loadDashboardData}
          disabled={loading}
        >
          Refresh Queue
        </button>
      </div>

      <div className="stats-row stats-row-4">
        <div className="stat-card">
          <span className="stat-label">Waiting (Booked)</span>
          <strong className="stat-value text-blue">{bookedCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">In Progress</span>
          <strong className="stat-value text-teal">{activeCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Completed</span>
          <strong className="stat-value text-green">{completedCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Available Doctors</span>
          <strong className="stat-value">
            {availableDoctorsCount} / {doctors.length}
          </strong>
        </div>
      </div>

      {notice && (
        <div className="alert alert-success" role="status">
          {notice}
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
          <p>Loading doctor dashboard...</p>
        </div>
      ) : (
        <div className="doctor-dashboard-stack">
          <div className="card">
            <div className="section-heading-row">
              <div>
                <h2 className="card-title">Appointment Management</h2>
                <p className="card-subtitle">
                  Progress appointments strictly in order: Booked → Checked-in →
                  In-consultation → Completed
                </p>
              </div>
            </div>

            <div className="queue-filters">
              <div className="search-input-wrap compact">
                <SearchIcon size={15} />
                <input
                  type="search"
                  placeholder="Search patient, doctor, or MS no..."
                  value={queueSearch}
                  onChange={(e) => setQueueSearch(e.target.value)}
                  aria-label="Search appointments"
                />
              </div>

              <select
                value={queueStatus}
                onChange={(e) => setQueueStatus(e.target.value)}
                aria-label="Filter queue by status"
              >
                <option value="all">All Statuses</option>
                <option value="booked">Booked</option>
                <option value="checked-in">Checked-in</option>
                <option value="in-consultation">In-consultation</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <select
                value={queueDoctor}
                onChange={(e) => setQueueDoctor(e.target.value)}
                aria-label="Filter queue by doctor"
              >
                <option value="all">All Doctors</option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name}
                  </option>
                ))}
              </select>
            </div>

            {filteredAppointments.length === 0 ? (
              <div className="empty-state">
                <p>No clinic appointments match the current filter.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="clinic-table">
                  <thead>
                    <tr>
                      <th>Appointment No</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Date & Slot</th>
                      <th>Visit</th>
                      <th>Consultation Flow</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAppointments.map((appt) => {
                      const nextAction = NEXT_STATUS_ACTION[appt.status];
                      const currentStepIdx = WORKFLOW_STEPS.indexOf(appt.status);
                      return (
                        <tr key={appt._id}>
                          <td className="mono-cell">{appt.appointmentNo}</td>
                          <td>
                            <div className="cell-primary">
                              {appt.patientId?.name || 'Patient'}
                            </div>
                            <div className="cell-secondary">
                              {appt.patientId?.phone || ''}
                            </div>
                          </td>
                          <td>
                            <div className="cell-primary">
                              {appt.doctorId?.name || 'Doctor'}
                            </div>
                            <div className="cell-secondary">
                              {appt.doctorId?.specialization || ''}
                            </div>
                          </td>
                          <td>
                            <div className="cell-primary">
                              {formatDateDDMMYYYY(appt.date)}
                            </div>
                            <div className="cell-secondary">{appt.timeSlot}</div>
                          </td>
                          <td>
                            {appt.visitType === 'video' ? (
                              <span className="video-tag">
                                <VideoIcon size={12} /> VIDEO
                              </span>
                            ) : (
                              <span>In-person</span>
                            )}
                          </td>
                          <td>
                            <div className="flow-cell">
                              <span
                                className={`status-badge badge-${appt.status}`}
                              >
                                {appt.status}
                              </span>
                              {appt.status !== 'cancelled' && (
                                <div
                                  className="step-dots"
                                  aria-label="Workflow progress"
                                >
                                  {WORKFLOW_STEPS.map((step, idx) => (
                                    <span
                                      key={step}
                                      className={`step-dot ${
                                        idx <= currentStepIdx ? 'done' : ''
                                      }`}
                                      title={step}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                          <td>
                            {nextAction ? (
                              <button
                                type="button"
                                className="btn btn-teal-sm"
                                disabled={updatingId === appt._id}
                                onClick={() =>
                                  handleAdvanceStatus(appt, nextAction.next)
                                }
                              >
                                {updatingId === appt._id
                                  ? 'Updating...'
                                  : nextAction.label}
                              </button>
                            ) : (
                              <span className="muted-text">No further step</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <div className="section-heading-row">
              <div>
                <h2 className="card-title">Doctor Availability</h2>
                <p className="card-subtitle">
                  Toggle specialist availability (automatically invalidates
                  server cache).
                </p>
              </div>
              {cacheHeader && (
                <span className="cache-pill">X-Cache: {cacheHeader}</span>
              )}
            </div>

            <div className="availability-grid">
              {doctors.map((doc) => (
                <div key={doc._id} className="availability-item">
                  <div>
                    <div className="avail-head">
                      <h3>{doc.name}</h3>
                      <span
                        className={`availability-pill ${
                          doc.isAvailable ? 'available' : 'unavailable'
                        }`}
                      >
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </div>
                    <p className="doctor-spec">
                      {doc.specialization} • ₹{doc.consultationFee}
                    </p>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      doc.isAvailable ? 'btn-outline' : 'btn-primary-sm'
                    }`}
                    disabled={updatingId === doc._id}
                    onClick={() => handleToggleAvailability(doc)}
                  >
                    {updatingId === doc._id
                      ? 'Saving...'
                      : doc.isAvailable
                        ? 'Set Unavailable'
                        : 'Set Available'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
