import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT from localStorage to every outgoing request when available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('medislot_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Extracts a clean, user-friendly error object from Axios responses,
 * preserving HTTP status codes (400, 401, 403, 409) for page handlers.
 */
export const extractApiError = (error, fallbackMessage = 'Something went wrong.') => {
  const status = error?.response?.status || 0;
  const serverMessage = error?.response?.data?.message;

  let message = serverMessage || error?.message || fallbackMessage;

  if (!serverMessage) {
    if (status === 401) {
      message = 'Your session has expired or is invalid. Please log in again.';
    } else if (status === 403) {
      message = 'You do not have permission to perform this action.';
    } else if (status === 409) {
      message = 'Conflict: this slot or record already exists.';
    } else if (status === 400) {
      message = 'Invalid request data. Please check your inputs.';
    }
  }

  return { status, message };
};

export const loginUser = async ({ email, password }) => {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
};

export const registerUser = async ({ name, email, password, phone }) => {
  const response = await api.post('/auth/register', { name, email, password, phone });
  return response.data;
};

export const fetchDoctors = async () => {
  const response = await api.get('/doctors');
  return {
    doctors: response.data.doctors || [],
    cacheStatus: response.headers['x-cache'] || 'MISS',
  };
};

export const updateDoctorAvailability = async (doctorId, isAvailable) => {
  const response = await api.patch(`/doctors/${doctorId}`, { isAvailable });
  return response.data;
};

export const bookAppointment = async ({ doctorId, date, timeSlot, visitType }) => {
  const response = await api.post('/appointments', {
    doctorId,
    date,
    timeSlot,
    visitType,
  });
  return response.data;
};

export const fetchMyAppointments = async () => {
  const response = await api.get('/appointments/my');
  return response.data.appointments || [];
};

export const fetchBookedSlots = async (doctorId, date) => {
  const response = await api.get('/appointments/slots', {
    params: { doctorId, date },
  });
  return response.data.bookedSlots || [];
};

export const fetchAllAppointments = async () => {
  const response = await api.get('/appointments');
  return response.data.appointments || [];
};

export const cancelAppointment = async (appointmentId) => {
  const response = await api.patch(`/appointments/${appointmentId}/cancel`);
  return response.data;
};

export const updateAppointmentStatus = async (appointmentId, status) => {
  const response = await api.patch(`/appointments/${appointmentId}/status`, { status });
  return response.data;
};

export default api;

