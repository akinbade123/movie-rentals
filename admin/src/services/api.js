import axios from "axios";

import { API_BASE_URL } from "../config";

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers["x-auth-token"] = token;
  }

  return config;
});

// Expired/invalid token or lost admin rights: log out and show the login page.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const sentToken = error.config?.headers?.["x-auth-token"];

    if (sentToken && (status === 401 || status === 403)) {
      localStorage.removeItem("token");
      window.location.reload();
    }

    return Promise.reject(error);
  },
);

// Read the (unverified) JWT payload for UI decisions only.
// The server still enforces admin access on every request.
const decodeToken = (token) => {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
};

export const login = async (email, password) => {
  const response = await api.post("/auth", {
    email,
    password,
  });

  const token = response.data;

  if (!decodeToken(token)?.isAdmin) {
    throw new Error("This account does not have admin access.");
  }

  return token;
};

export default api;
