import axios from "axios";

// Backend runs on PORT=5000 per .env — adjust if it changes
const api = axios.create({
  baseURL: "http://localhost:5000",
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

export default api;
