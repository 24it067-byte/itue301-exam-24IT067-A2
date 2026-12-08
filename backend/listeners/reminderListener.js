const appointmentEvents = require('../events/appointmentEvents');

let isListenerRegistered = false;

/**
 * Registers the appointment-booked reminder listener once when the server starts.
 */
const registerReminderListener = () => {
  if (isListenerRegistered) {
    return;
  }

  appointmentEvents.on('appointment-booked', (payload) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = payload || {};
      const formattedDate =
        date instanceof Date ? date.toISOString().split('T')[0] : String(date);

      console.log(
        `[REMINDER] start - Appointment ${appointmentNo} with ${doctorName} on ${formattedDate} at ${timeSlot}`
      );

      // Simulate an asynchronous 2-second SMS reminder dispatch
      setTimeout(() => {
        try {
          console.log(
            `[REMINDER] done - SMS reminder sent for appointment ${appointmentNo}`
          );
        } catch (timerError) {
          console.error('[REMINDER ERROR]', timerError.message);
        }
      }, 2000);
    } catch (error) {
      console.error('[REMINDER ERROR]', error.message);
    }
  });

  isListenerRegistered = true;
};

module.exports = { registerReminderListener };

