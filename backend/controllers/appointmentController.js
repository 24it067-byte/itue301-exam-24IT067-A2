const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');
const { parseMidnightUTC } = require('../middleware/validateAppointment');

// Strict forward-only state machine for doctor appointment progress
const NEXT_VALID_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

/**
 * Generates a unique appointment number formatted as MS + timestamp + random digits.
 */
const generateAppointmentNo = () => {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `MS${Date.now()}${randomDigits}`;
};

/**
 * Computes payable fee strictly on the server, ignoring any client-supplied fee.
 */
const calculateServerFee = (consultationFee, visitType) => {
  if (visitType === 'video') {
    return Math.round(consultationFee * 0.8);
  }
  return consultationFee;
};

/**
 * POST /api/v1/appointments
 * Books an appointment atomically using MongoDB partial unique index protection.
 */
const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.validatedAppointment;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    if (!doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'This doctor is currently unavailable for appointments.',
      });
    }

    // Fast pre-check before insert; the partial unique index enforces atomicity under concurrency
    const existingActive = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingActive) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor and date.',
      });
    }

    const serverFee = calculateServerFee(doctor.consultationFee, visitType);
    const appointmentNo = generateAppointmentNo();

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId: doctor._id,
      date,
      timeSlot,
      visitType,
      fee: serverFee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization consultationFee');

    // Emit async reminder event without blocking the HTTP 201 response
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      appointment,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor and date.',
      });
    }
    return next(error);
  }
};

/**
 * GET /api/v1/appointments/my
 * Returns the logged-in patient's appointments sorted newest first.
 */
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization consultationFee')
      .sort({ date: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/appointments
 * Returns all clinic appointments for the Doctor Panel.
 */
const getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .populate('doctorId', 'name specialization consultationFee')
      .populate('patientId', 'name email phone')
      .sort({ date: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Cancels a booked appointment owned by the logged-in user.
 */
const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status "${appointment.status}". Only booked appointments can be cancelled.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization consultationFee');

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      appointment,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/appointments/:id/status
 * Advances an appointment status strictly along:
 * booked -> checked-in -> in-consultation -> completed
 */
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status: nextStatus } = req.body;

    if (!nextStatus) {
      return res.status(400).json({
        success: false,
        message: 'Target status is required.',
      });
    }

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const expectedNext = NEXT_VALID_STATUS[appointment.status];
    if (!expectedNext || nextStatus !== expectedNext) {
      return res.status(400).json({
        success: false,
        message: expectedNext
          ? `Invalid status transition from "${appointment.status}" to "${nextStatus}". Expected "${expectedNext}".`
          : `Appointment with status "${appointment.status}" cannot be updated further.`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization consultationFee');
    await appointment.populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to "${nextStatus}".`,
      appointment,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/appointments/slots?doctorId=...&date=...
 * Returns active (non-cancelled) time slots already occupied for a doctor and date.
 */
const getBookedSlots = async (req, res, next) => {
  try {
    const { doctorId, date } = req.query;

    if (!doctorId || !mongoose.Types.ObjectId.isValid(doctorId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid doctorId query parameter is required.',
      });
    }

    const normalizedDate = parseMidnightUTC(date);
    if (!normalizedDate) {
      return res.status(400).json({
        success: false,
        message: 'A valid date (YYYY-MM-DD) query parameter is required.',
      });
    }

    const activeAppointments = await Appointment.find({
      doctorId,
      date: normalizedDate,
      status: { $ne: 'cancelled' },
    }).select('timeSlot -_id');

    return res.status(200).json({
      success: true,
      bookedSlots: activeAppointments.map((item) => item.timeSlot),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  getAllAppointments,
  getBookedSlots,
  cancelAppointment,
  updateAppointmentStatus,
};

