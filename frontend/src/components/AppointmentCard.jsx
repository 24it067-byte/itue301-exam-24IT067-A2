import {
  CalendarIcon,
  ClinicIcon,
  ClockIcon,
  VideoIcon,
} from './Icons';

/**
 * Formats an ISO date string or Date object as DD/MM/YYYY in UTC
 * so midnight UTC dates never shift across local timezones.
 */
const formatDateDDMMYYYY = (dateValue) => {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';

  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

const getDoctorInitials = (name = '') => {
  const cleaned = name.replace(/^Dr\.?\s+/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const STATUS_META = {
  booked: { label: 'Booked', className: 'badge-booked' },
  'checked-in': { label: 'Checked-in', className: 'badge-checked-in' },
  'in-consultation': {
    label: 'In-consultation',
    className: 'badge-in-consultation',
  },
  completed: { label: 'Completed', className: 'badge-completed' },
  cancelled: { label: 'Cancelled', className: 'badge-cancelled' },
};

/**
 * Presentational component displaying a single appointment card.
 */
export default function AppointmentCard({
  appointmentNo,
  doctorName,
  specialization,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusInfo = STATUS_META[status] || {
    label: status || 'Unknown',
    className: 'badge-cancelled',
  };

  const isVideo = visitType === 'video';
  const isBooked = status === 'booked';

  return (
    <article className={`appointment-card status-border-${status}`}>
      <div className="appointment-card-header">
        <div className="appointment-doctor-row">
          <div className="doctor-avatar" aria-hidden="true">
            {getDoctorInitials(doctorName)}
          </div>
          <div>
            <span className="appointment-no">{appointmentNo}</span>
            <h3 className="appointment-doctor">{doctorName}</h3>
            {specialization && (
              <p className="appointment-spec">{specialization}</p>
            )}
          </div>
        </div>

        <div className="appointment-badges">
          {isVideo && (
            <span className="video-tag">
              <VideoIcon size={12} /> VIDEO
            </span>
          )}
          <span className={`status-badge ${statusInfo.className}`}>
            {statusInfo.label}
          </span>
        </div>
      </div>

      <div className="appointment-details-grid">
        <div className="detail-item">
          <span className="detail-label">
            <CalendarIcon size={13} /> Date
          </span>
          <span className="detail-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">
            <ClockIcon size={13} /> Time Slot
          </span>
          <span className="detail-value">{timeSlot}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">
            {isVideo ? <VideoIcon size={13} /> : <ClinicIcon size={13} />} Visit
            Type
          </span>
          <span className="detail-value">
            {isVideo ? 'Video Consultation' : 'In-person Visit'}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Payable Fee</span>
          <span className="detail-value fee-value">₹{fee}</span>
        </div>
      </div>

      {isBooked && typeof onCancel === 'function' && (
        <div className="appointment-card-footer">
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel Appointment
          </button>
        </div>
      )}
    </article>
  );
}
