import axios from 'axios';

// Dynamically determine the backend API base URL
const getBaseURL = () => {
    const envUrl = import.meta.env.VITE_API_BASE_URL;
    if (!envUrl) {
        // Local development fallback
        return 'http://localhost:5000/api';
    }
    
    // Clean and normalize trailing slashes
    const trimmed = envUrl.trim().replace(/\/+$/, '');
    // Ensure the endpoint path cleanly ends with /api
    return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

// Create a base Axios instance
const api = axios.create({
    baseURL: getBaseURL(),
});

// Intercept outgoing requests to attach JWT authentication header
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default api;
