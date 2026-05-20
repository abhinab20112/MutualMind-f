import axios from 'axios';

let baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

// Bulletproof against configuration mistakes: ensure it always ends with /api
if (baseURL && !baseURL.endsWith('/api')) {
  baseURL = baseURL.replace(/\/$/, '') + '/api';
}

const axiosInstance = axios.create({
  baseURL,
});

export default axiosInstance;
