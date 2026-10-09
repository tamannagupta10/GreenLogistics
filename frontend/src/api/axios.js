import axios from "axios";

// Backend URL: set VITE_API_URL in frontend/.env for deployment; defaults to local backend.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token (from login/signup) to every request if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("gl_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the token has expired, send the user back to login
api.interceptors.response.use(
  (r) => r,
  (err) => {
    const path = window.location.pathname;
    if (err.response?.status === 401 && !["/login", "/signup", "/"].includes(path)) {
      localStorage.removeItem("gl_token");
      localStorage.removeItem("gl_user");
      window.location.assign("/login");
    }
    return Promise.reject(err);
  }
);

export default api;
