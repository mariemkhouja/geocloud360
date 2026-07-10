import axios from "axios";
import type { AxiosError, AxiosRequestConfig } from "axios";

const API_HOST = window.location.hostname;
const API_BASE = `http://${API_HOST}:8000/api`;

const api = axios.create({
  baseURL: API_BASE,
});

const getAccess = () => localStorage.getItem("access_token");

const getRefresh = () => localStorage.getItem("refresh_token");

export const setTokens = (access: string, refresh?: string) => {
  localStorage.setItem("access_token", access);
  localStorage.setItem("access", access);

  if (refresh) {
    localStorage.setItem("refresh_token", refresh);
    localStorage.setItem("refresh", refresh);
  }
};

const clearTokensAndRedirect = () => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("access");
  localStorage.removeItem("refresh");
  localStorage.removeItem("user");

  if (window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
};

api.interceptors.request.use((config) => {
  const token = getAccess();

  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

function subscribeTokenRefresh(cb: (token: string) => void) {
  refreshSubscribers.push(cb);
}

function onRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & {
      _retry?: boolean;
    };

    if (!error.response || !originalRequest) {
      return Promise.reject(error);
    }

    if (error.response.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refresh = getRefresh();

      if (!refresh) {
        clearTokensAndRedirect();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve) => {
          subscribeTokenRefresh((newToken) => {
            originalRequest.headers = originalRequest.headers ?? {};
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            resolve(api(originalRequest));
          });
        });
      }

      isRefreshing = true;

      try {
        const refreshRes = await axios.post(`${API_BASE}/token/refresh/`, {
          refresh,
        });

        const newAccess = refreshRes.data.access as string;

        setTokens(newAccess);

        isRefreshing = false;
        onRefreshed(newAccess);

        originalRequest.headers = originalRequest.headers ?? {};
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;

        return api(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        refreshSubscribers = [];
        clearTokensAndRedirect();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// AUTH
export const login = async (email: string, password: string) => {
  const res = await api.post("/auth/login/", { email, password });

  if (res.data?.access && res.data?.refresh) {
    setTokens(res.data.access, res.data.refresh);

    localStorage.setItem(
      "user",
      JSON.stringify(res.data.user ?? { email })
    );
  }

  return res;
};

export const register = (payload: {
  nom_complet: string;
  email: string;
  password: string;
  password_confirm: string;
  role?: string;
}) => api.post("/auth/register/", payload);

export const forgotPassword = (email: string) =>
  api.post("/auth/forgot-password/", { email });

export const logout = () => clearTokensAndRedirect();

// SITES
export const getSites = () => api.get("/sites/");

export const createSite = (formData: FormData) =>
  api.post("/sites/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const updateSite = (id: number, formData: FormData) =>
  api.put(`/sites/${id}/`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const deleteSite = (id: number) => api.delete(`/sites/${id}/`);

export const getSiteDetails = (id: number) =>
  api.get(`/sites/${id}/details/`);

// EQUIPEMENTS
export const getEquipements = () => api.get("/equipements/");

export const createEquipement = (data: FormData) =>
  api.post("/equipements/", data, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const updateEquipement = (id: number, data: FormData) =>
  api.put(`/equipements/${id}/`, data, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const deleteEquipement = (id: number) =>
  api.delete(`/equipements/${id}/`);

// RECTIFS
export const getRectifs = () => api.get("/rectifs/");

export const getRectifById = (id: number) => api.get(`/rectifs/${id}/`);

export const createRectif = (data: FormData | Record<string, unknown>) =>
  api.post("/rectifs/", data, {
    headers:
      data instanceof FormData
        ? { "Content-Type": "multipart/form-data" }
        : undefined,
  });

export const updateRectif = (
  id: number,
  data: FormData | Record<string, unknown>
) =>
  api.put(`/rectifs/${id}/`, data, {
    headers:
      data instanceof FormData
        ? { "Content-Type": "multipart/form-data" }
        : undefined,
  });

export const patchRectif = (
  id: number,
  data: FormData | Record<string, unknown>
) =>
  api.patch(`/rectifs/${id}/`, data, {
    headers:
      data instanceof FormData
        ? { "Content-Type": "multipart/form-data" }
        : undefined,
  });

export const deleteRectif = (id: number) => api.delete(`/rectifs/${id}/`);

// NOTIFICATIONS
export const getNotifications = () => api.get("/notifications/");

export const markNotificationRead = (id: number) =>
  api.patch(`/notifications/${id}/read/`);

export const markAllNotificationsAsRead = () =>
  api.post("/notifications/read-all/");

// GROUPES
export const getGroups = () => api.get("/groups/");

export const createGroup = (payload: { nom: string; membres: number[] }) =>
  api.post("/groups/", payload);

// MESSAGERIE
export const getMessages = () => api.get("/messages/");

export const sendMessage = (payload: {
  destinataire: number;
  contenu: string;
  site?: number | null;
  rectif?: number | null;
}) => api.post("/messages/", payload);

export const markMessageAsRead = (id: number) =>
  api.patch(`/messages/${id}/read/`);

export const getUsersForMessages = () => api.get("/users/");

// DASHBOARD
export const getDashboard = () => api.get("/dashboard/");
export const getActivityFeed = () => api.get("/activity-feed/");
export const getFormChoices = () => api.get("/form-choices/");

// TECHNICIENS LIVE
export const sendTechnicianHeartbeat = (payload?: {
  latitude?: number;
  longitude?: number;
}) => api.post("/techniciens/heartbeat/", payload ?? {});

export const getTechniciensLive = () => api.get("/techniciens/live/");

// AI
export const analyzeImage = (formData: FormData) =>
  api.post("/analyze-image/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export default api;