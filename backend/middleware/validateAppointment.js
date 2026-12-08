const mongoose = require('mongoose');
const {
  ALLOWED_TIME_SLOTS,
  ALLOWED_VISIT_TYPES,
} = require('../models/Appointment');

/**
 * Parses a date input into midnight UTC (00:00:00.000Z).
 * Accepts YYYY-MM-DD strings or valid ISO date strings.
 */
const parseMidnightUTC = (dateInput) => {
  if (typeof dateInput !== 'string' || !dateInput.trim()) {
    return null;
  }

  const trimmed = dateInput.trim();
  const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);

  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    const utcDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));

    // Reject impossible calendar dates like 2026-02-31
    if (
      utcDate.getUTCFullYear() !== year ||
      utcDate.getUTCMonth() !== month - 1 ||
      utcDate.getUTCDate() !== day
    ) {
      return null;
    }
    return utcDate;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return new Date(
    Date.UTC(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth(),
      parsed.getUTCDate(),
      0,
      0,
      0,
      0
    )
  );
};

/**
 * Validates appointment payload before any database query runs.
 */
const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;
  const errors = [];

  if (!doctorId || !mongoose.Types.ObjectId.isValid(doctorId)) {
    errors.push('A valid doctorId is required.');
  }

  const normalizedDate = parseMidnightUTC(date);
  if (!normalizedDate) {
    errors.push('A valid appointment date (YYYY-MM-DD) is required.');
  } else {
    // Reject booking dates in the past (comparing midnight UTC against today's midnight UTC)
    const now = new Date();
    const todayUTC = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0)
    );
    if (normalizedDate < todayUTC) {
      errors.push('Appointment date cannot be in the past.');
    }
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    errors.push(
      `Invalid timeSlot. Allowed slots: ${ALLOWED_TIME_SLOTS.join(', ')}.`
    );
  }

  const normalizedVisitType =
    typeof visitType === 'string' ? visitType.trim().toLowerCase() : '';
  if (!ALLOWED_VISIT_TYPES.includes(normalizedVisitType)) {
    errors.push('visitType must be either "in-person" or "video".');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors,
    });
  }

  req.validatedAppointment = {
    doctorId,
    date: normalizedDate,
    timeSlot,
    visitType: normalizedVisitType,
  };

  return next();
};

module.exports = validateAppointment;
module.exports.parseMidnightUTC = parseMidnightUTC;

