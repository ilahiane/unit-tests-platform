import axios from "axios";
import { getTokens, setTokens, clearTokens } from "./auth";

const API_BASE =
  import.meta.env.VITE_API_BASE ||
  `${window.location.protocol}//${window.location.hostname}:8000`;



export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: false,
});

api.interceptors.request.use((config) => {
  const t = getTokens();
  if (t?.access_token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${t.access_token}`;
  }
  return config;
});

let refreshing: Promise<void> | null = null;

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const status = err?.response?.status;
    const original = err.config as any;

    if (status === 401 && !original?._retry) {
      original._retry = true;

      if (!refreshing) {
        refreshing = (async () => {
          const t = getTokens();
          if (!t?.refresh_token) throw err;

          const { data } = await axios.post(`${API_BASE}/auth/refresh`, {
            refresh_token: t.refresh_token,
          });

          setTokens(data);
        })().finally(() => (refreshing = null));
      }

      try {
        await refreshing;
        return api(original);
      } catch (e) {
        clearTokens();
        return Promise.reject(e);
      }
    }

    return Promise.reject(err);
  }
);
