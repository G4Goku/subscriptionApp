import axios from "axios";

const AUTH_TOKEN_KEY = "authToken";

export const AUTH_EXPIRED_EVENT = "auth:expired";
export const SUBSCRIPTION_REQUIRED_EVENT = "subscription:required";

export const getAuthToken = () => localStorage.getItem(AUTH_TOKEN_KEY);
export const setAuthToken = (token) => localStorage.setItem(AUTH_TOKEN_KEY, token);
export const clearAuthToken = () => localStorage.removeItem(AUTH_TOKEN_KEY);

const client = axios.create({
  baseURL: process.env.REACT_APP_BASE_URL || "http://localhost:5000/api/v1/netflixClone",
  timeout: 20000,
});

// One place that attaches the token, so every verb is authenticated the same
// way. The server expects `x-auth-token: Bearer <jwt>`.
client.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) config.headers["x-auth-token"] = `Bearer ${token}`;
  return config;
});

// The server is the authority on both sign-in and membership. When it says a
// session ended or a plan lapsed, the auth context hears about it and the
// route guards move the user on, wherever the request came from.
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const hadToken = Boolean(getAuthToken());
    if (status === 401 && hadToken) {
      clearAuthToken();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    if (status === 402 && error?.response?.data?.code === "SUBSCRIPTION_REQUIRED") {
      window.dispatchEvent(new Event(SUBSCRIPTION_REQUIRED_EVENT));
    }
    return Promise.reject(error);
  }
);

/**
 * The message to show for a failed request: the server's own when it sent one.
 */
export const errorMessage = (error, fallback = "Something went wrong. Try again.") => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === "ERR_NETWORK") return "Can't reach the server. Check that the API is running.";
  return fallback;
};

class APIClient {
  get = (path, params) => client.get(path, { params });

  create = (path, data) => client.post(path, data);

  update = (path, data) => client.patch(path, data);

  delete = (path, config) => client.delete(path, { ...config });
}

export { APIClient, client };
