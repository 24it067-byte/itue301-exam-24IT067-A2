const EventEmitter = require('events');

/**
 * Custom EventEmitter for appointment lifecycle domain events.
 */
class AppointmentEventEmitter extends EventEmitter {}

const appointmentEvents = new AppointmentEventEmitter();

// Prevent unhandled 'error' events from crashing the Node process
appointmentEvents.on('error', (error) => {
  console.error('[APPOINTMENT EVENT ERROR]', error.message);
});

module.exports = appointmentEvents;

