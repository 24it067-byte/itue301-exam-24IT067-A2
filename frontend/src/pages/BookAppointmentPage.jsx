import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  CalendarIcon,
  CheckCircleIcon,
  ClinicIcon,
  ClockIcon,
  SearchIcon,
  VideoIcon,
} from '../components/Icons';
import {
  bookAppointment,
  extractApiError,
  fetchBookedSlots,
  fetchDoctors,
} from '../services/api';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const getTodayInputValue = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDoctorInitials = (name = '') => {
  const cleaned = name.replace(/^Dr\.?\s+/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

export default function BookAppointmentPage() {
  const location = useLocation();
  const preselectedDoctorId = location.state?.preselectedDoctorId || '';

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpec, setSelectedSpec] = useState('All');

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayInputValue);
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [bookedSlots, setBookedSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedConfirmation, setBookedConfirmation] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadDoctors = async () => {
      setDoctorsLoading(true);
      setDoctorsError('');
      try {
        const { doctors: doctorList } = await fetchDoctors();
        if (!isMounted) return;
        setDoctors(doctorList);

        const preselected = doctorList.find(
          (doc) => doc._id === preselectedDoctorId
        );
        const firstAvailable = doctorList.find((doc) => doc.isAvailable);
        if (preselected) {
          setDoctorId(preselected._id);
        } else if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        } else if (doctorList.length > 0) {
          setDoctorId(doctorList[0]._id);
        }
      } catch (err) {
        if (!isMounted) return;
        const { message } = extractApiError(err, 'Failed to load doctors.');
        setDoctorsError(message);
      } finally {
        if (isMounted) setDoctorsLoading(false);
      }
    };

    loadDoctors();
    return () => {
      isMounted = false;
    };
  }, [preselectedDoctorId]);

  useEffect(() => {
    let isMounted = true;

    const loadOccupiedSlots = async () => {
      if (!doctorId || !date) {
        setBookedSlots([]);
        return;
      }
      setSlotsLoading(true);
      try {
        const occupied = await fetchBookedSlots(doctorId, date);
        if (!isMounted) return;
        setBookedSlots(occupied);
        // If current timeSlot is occupied, automatically jump to the first open slot
        if (occupied.includes(timeSlot)) {
          const firstOpen = TIME_SLOTS.find((slot) => !occupied.includes(slot));
          if (firstOpen) setTimeSlot(firstOpen);
        }
      } catch {
        if (isMounted) setBookedSlots([]);
      } finally {
        if (isMounted) setSlotsLoading(false);
      }
    };

    loadOccupiedSlots();
    return () => {
      isMounted = false;
    };
  }, [doctorId, date]);

  const specializations = [
    'All',
    ...Array.from(new Set(doctors.map((doc) => doc.specialization))),
  ];

  const filteredDoctors = doctors.filter((doc) => {
    const matchesSpec =
      selectedSpec === 'All' || doc.specialization === selectedSpec;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      doc.name.toLowerCase().includes(q) ||
      doc.specialization.toLowerCase().includes(q);
    return matchesSpec && matchesQuery;
  });

  const selectedDoctor = doctors.find((doc) => doc._id === doctorId) || null;

  // Compute live payable fee during render without storing it in separate state
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const isSelectedSlotBooked = bookedSlots.includes(timeSlot);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setBookedConfirmation(null);

    if (!doctorId || !selectedDoctor) {
      setSubmitError('Please select a doctor.');
      return;
    }

    if (!selectedDoctor.isAvailable) {
      setSubmitError(
        `${selectedDoctor.name} is currently unavailable. Please choose an available doctor.`
      );
      return;
    }

    if (!date) {
      setSubmitError('Please choose an appointment date.');
      return;
    }

    if (isSelectedSlotBooked) {
      setSubmitError(
        `Slot ${timeSlot} is already booked. Please choose another available time slot.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await bookAppointment({
        doctorId,
        date,
        timeSlot,
        visitType,
      });

      setBookedConfirmation(response.appointment);
      setBookedSlots((prev) => [...prev, timeSlot]);
    } catch (err) {
      const { message } = extractApiError(err, 'Could not book appointment.');
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h1>Book an Appointment</h1>
          <p className="page-subtitle">
            Browse verified specialists, inspect live morning slot availability,
            and confirm your visit instantly.
          </p>
        </div>
        <div className="booking-steps-pill">
          <span>1. Pick Doctor</span>
          <span>→</span>
          <span>2. Choose Date & Slot</span>
          <span>→</span>
          <span>3. Confirm Visit</span>
        </div>
      </div>

      {doctorsLoading ? (
        <div className="loading-state">
          <div className="spinner" />
          <p>Loading clinic specialists...</p>
        </div>
      ) : doctorsError ? (
        <div className="alert alert-error" role="alert">
          {doctorsError}
        </div>
      ) : (
        <div className="booking-grid">
          <div className="card">
            <h2 className="card-title">1. Select Clinic Specialist</h2>
            <p className="card-subtitle">
              Filter by specialization or search by doctor name.
            </p>

            <div className="search-input-wrap">
              <SearchIcon size={16} />
              <input
                type="search"
                placeholder="Search doctor or specialization..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search doctors"
              />
            </div>

            <div className="spec-chips">
              {specializations.map((spec) => (
                <button
                  key={spec}
                  type="button"
                  className={`spec-chip ${selectedSpec === spec ? 'active' : ''}`}
                  onClick={() => setSelectedSpec(spec)}
                >
                  {spec}
                </button>
              ))}
            </div>

            <div className="doctor-list">
              {filteredDoctors.length === 0 ? (
                <p className="muted-text">
                  No doctors match "{searchQuery}" in {selectedSpec}.
                </p>
              ) : (
                filteredDoctors.map((doc) => {
                  const isSelected = doc._id === doctorId;
                  return (
                    <button
                      key={doc._id}
                      type="button"
                      className={`doctor-option ${isSelected ? 'selected' : ''} ${
                        !doc.isAvailable ? 'unavailable' : ''
                      }`}
                      onClick={() => setDoctorId(doc._id)}
                    >
                      <div className="doctor-option-main">
                        <div className="doctor-option-identity">
                          <div className="doctor-avatar sm" aria-hidden="true">
                            {getDoctorInitials(doc.name)}
                          </div>
                          <div>
                            <h3>{doc.name}</h3>
                            <p className="doctor-spec">{doc.specialization}</p>
                          </div>
                        </div>
                        <span
                          className={`availability-pill ${
                            doc.isAvailable ? 'available' : 'unavailable'
                          }`}
                        >
                          {doc.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </div>

                      <div className="doctor-option-meta">
                        <span>
                          <ClinicIcon size={14} /> In-person: ₹
                          {doc.consultationFee}
                        </span>
                        <span className="video-price-hint">
                          <VideoIcon size={14} /> Video (20% off): ₹
                          {Math.round(doc.consultationFee * 0.8)}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">2. Appointment Details</h2>
            <p className="card-subtitle">
              {selectedDoctor
                ? `Booking with ${selectedDoctor.name} (${selectedDoctor.specialization})`
                : 'Select a doctor to continue.'}
            </p>

            {bookedConfirmation && (
              <div className="alert alert-success confirmation-card" role="status">
                <div className="confirmation-header">
                  <CheckCircleIcon size={20} />
                  <strong>Appointment Confirmed!</strong>
                </div>
                <p className="confirmation-no">
                  Appointment Number:{' '}
                  <span>{bookedConfirmation.appointmentNo}</span>
                </p>
                <p>
                  {bookedConfirmation.doctorId?.name} on{' '}
                  {new Date(bookedConfirmation.date).toLocaleDateString('en-GB', {
                    timeZone: 'UTC',
                  })}{' '}
                  at {bookedConfirmation.timeSlot} ({bookedConfirmation.visitType})
                  — Fee ₹{bookedConfirmation.fee}
                </p>
                <Link to="/my-appointments" className="confirmation-link">
                  Go to My Appointments →
                </Link>
              </div>
            )}

            {submitError && (
              <div className="alert alert-error" role="alert">
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="form-stack">
              <div className="form-group">
                <label htmlFor="doctor-select">Selected Doctor</label>
                <select
                  id="doctor-select"
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  disabled={submitting}
                  required
                >
                  <option value="">-- Select a Doctor --</option>
                  {doctors.map((doc) => (
                    <option key={doc._id} value={doc._id}>
                      {doc.name} ({doc.specialization}) — ₹{doc.consultationFee}{' '}
                      {doc.isAvailable ? '[Available]' : '[Unavailable]'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="appointment-date">
                  <CalendarIcon size={14} /> Appointment Date
                </label>
                <input
                  id="appointment-date"
                  type="date"
                  min={getTodayInputValue()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="form-group">
                <div className="slot-label-row">
                  <label htmlFor="time-slot">
                    <ClockIcon size={14} /> Select Time Slot
                  </label>
                  <span className="slot-legend">
                    {slotsLoading
                      ? 'Checking availability...'
                      : `${TIME_SLOTS.length - bookedSlots.length} of ${
                          TIME_SLOTS.length
                        } open`}
                  </span>
                </div>

                <div className="slot-grid" role="group" aria-label="Time Slots">
                  {TIME_SLOTS.map((slot) => {
                    const isBooked = bookedSlots.includes(slot);
                    const isSelected = timeSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={submitting || isBooked}
                        className={`slot-chip ${isSelected ? 'selected' : ''} ${
                          isBooked ? 'occupied' : ''
                        }`}
                        onClick={() => setTimeSlot(slot)}
                        title={
                          isBooked ? 'Already booked' : `Select ${slot} slot`
                        }
                      >
                        <span>{slot}</span>
                        {isBooked && <small>Booked</small>}
                      </button>
                    );
                  })}
                </div>

                <select
                  id="time-slot"
                  className="sr-only"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  aria-label="Time Slot Select"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option
                      key={slot}
                      value={slot}
                      disabled={bookedSlots.includes(slot)}
                    >
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Visit Type</label>
                <div className="visit-type-toggle">
                  <button
                    type="button"
                    className={`toggle-option ${
                      visitType === 'in-person' ? 'active' : ''
                    }`}
                    onClick={() => setVisitType('in-person')}
                    disabled={submitting}
                  >
                    <div className="toggle-head">
                      <ClinicIcon size={16} />
                      <strong>In-person</strong>
                    </div>
                    <span>100% of consultation fee</span>
                  </button>
                  <button
                    type="button"
                    className={`toggle-option ${
                      visitType === 'video' ? 'active' : ''
                    }`}
                    onClick={() => setVisitType('video')}
                    disabled={submitting}
                  >
                    <div className="toggle-head">
                      <VideoIcon size={16} />
                      <strong>Video</strong>
                    </div>
                    <span>80% fee (Save 20%)</span>
                  </button>
                </div>
              </div>

              <div className="fee-summary-box">
                <div>
                  <span className="fee-summary-label">Live Payable Fee</span>
                  <p className="fee-summary-note">
                    {visitType === 'video'
                      ? 'Includes 20% telehealth discount (rounded to nearest rupee)'
                      : 'Standard clinic consultation fee'}
                  </p>
                </div>
                <span className="fee-summary-amount">₹{payableFee}</span>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={
                  submitting ||
                  isSelectedSlotBooked ||
                  (selectedDoctor && !selectedDoctor.isAvailable)
                }
              >
                {submitting
                  ? 'Confirming Appointment...'
                  : selectedDoctor && !selectedDoctor.isAvailable
                    ? 'Selected Doctor Unavailable'
                    : isSelectedSlotBooked
                      ? 'Selected Slot Occupied'
                      : 'Book Appointment'}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
