import axios from "axios";

import { API_BASE_URL } from "../config";

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Automatically attach the login token to protected requests.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers["x-auth-token"] = token;
  }

  return config;
});

// If a stored token is rejected (expired or invalid), clear it and send the
// user to sign in. Anonymous requests (no token) are left alone.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentToken = error.config?.headers?.["x-auth-token"];

    if (error.response?.status === 401 && sentToken) {
      localStorage.removeItem("token");

      if (window.location.pathname !== "/signin") {
        window.location.assign("/signin");
      }
    }

    return Promise.reject(error);
  },
);

// REGISTER USER
export const registerUser = async (userData) => {
  const response = await api.post("/users", userData);

  const token = response.data?.token || response.headers["x-auth-token"];

  if (token) {
    localStorage.setItem("token", token);
  }

  return response.data;
};

// LOGIN USER
export const loginUser = async (credentials) => {
  const response = await api.post("/auth", credentials);

  const token =
    typeof response.data === "string" ? response.data : response.data?.token;

  if (!token) {
    throw new Error("Login succeeded, but no token was returned.");
  }

  localStorage.setItem("token", token);

  return response.data;
};

// GET LOGGED-IN USER PROFILE
export const getCurrentUser = async () => {
  const response = await api.get("/users/me");
  return response.data;
};

// LOGOUT USER
export const logoutUser = () => {
  localStorage.removeItem("token");
};

// GET MOVIES
export const getMovies = async (params = {}) => {
  const response = await api.get("/movies", { params });
  return response.data;
};

// GET FEATURED MOVIES
export const getFeaturedMovies = async () => {
  const response = await api.get("/movies/featured");
  return response.data;
};

// GET SINGLE MOVIE
export const getMovie = async (id) => {
  const response = await api.get(`/movies/${id}`);
  return response.data;
};



// SUBSCRIPTION API

export const getMySubscription = async () => {
    const response = await api.get("/subscriptions/me");
    return response.data;
};

export const initializeSubscription = async () => {
    const response = await api.post("/subscriptions/initialize");
    return response.data;
};

export const verifySubscriptionPayment = async (reference) => {
    const response = await api.post("/subscriptions/verify", {
        reference,
    });
    return response.data;
};

export default api;
