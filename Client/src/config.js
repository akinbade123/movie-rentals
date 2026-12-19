// Single source of truth for the backend address.
// Set VITE_API_URL in Client/.env (e.g. https://api.example.com/api) for deployments.
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:4000/api"
).replace(/\/+$/, "");

export const API_ORIGIN = (() => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return "http://localhost:4000";
  }
})();
