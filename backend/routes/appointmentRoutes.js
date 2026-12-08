const express = require('express');
const {
  bookAppointment,
  getMyAppointments,
  getAllAppointments,
  getBookedSlots,
  cancelAppointment,
  updateAppointmentStatus,
} = require('../controllers/appointmentController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');

const router = express.Router();

router.get('/', authGuard, authorize('doctor', 'admin'), getAllAppointments);
router.post('/', authGuard, validateAppointment, bookAppointment);
router.get('/slots', authGuard, getBookedSlots);
router.get('/my', authGuard, getMyAppointments);
router.patch('/:id/cancel', authGuard, cancelAppointment);
router.patch('/:id/status', authGuard, authorize('doctor', 'admin'), updateAppointmentStatus);

module.exports = router;

