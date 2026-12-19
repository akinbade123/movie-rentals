// Single source of truth for the backend address.
// Set VITE_API_URL in admin/.env (e.g. https://api.example.com/api) for deployments.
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

// Turn a stored media path into a usable URL. Absolute URLs (R2) pass through;
// legacy relative paths (/uploads/...) are served by the backend.
export const mediaUrl = (path) => {
  if (!path || typeof path !== "string") return "";
  if (/^(https?:\/\/|data:|blob:)/i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
};
