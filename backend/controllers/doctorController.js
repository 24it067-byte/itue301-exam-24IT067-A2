const Doctor = require('../models/Doctor');
const { cache, DOCTORS_CACHE_KEY } = require('../config/cache');

/**
 * GET /api/v1/doctors
 * Returns all clinic doctors, served from node-cache when available (60s TTL).
 */
const getDoctors = async (req, res, next) => {
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);

    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(DOCTORS_CACHE_KEY, doctors);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/v1/doctors/:id
 * Updates a doctor's availability and invalidates the doctors cache.
 */
const updateDoctorAvailability = async (req, res, next) => {
  try {
    const { isAvailable } = req.body;

    if (typeof isAvailable !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isAvailable must be a boolean value.',
      });
    }

    const doctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      { isAvailable },
      { new: true, runValidators: true }
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    // Invalidate cache so subsequent GET /doctors requests reflect updated availability
    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: `Doctor availability updated to ${isAvailable ? 'available' : 'unavailable'}.`,
      doctor,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDoctors,
  updateDoctorAvailability,
};

