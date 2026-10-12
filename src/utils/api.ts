import axios from 'axios';

import { API_BASE_URL, API_V1_PREFIX } from '../config/api';
import {
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from '../services/session';

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;
let isHandlingUnauthorized = false;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

export { clearAuthToken, getAuthToken, setAuthToken };

async function handleUnauthorized() {
  if (isHandlingUnauthorized) {
    return;
  }

  isHandlingUnauthorized = true;

  try {
    await clearAuthToken();
    unauthorizedHandler?.();
  } finally {
    isHandlingUnauthorized = false;
  }
}

const api = axios.create({
  baseURL: `${API_BASE_URL}${API_V1_PREFIX}`,
});

api.interceptors.request.use(async config => {
  const token = await getAuthToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      void handleUnauthorized();
    }

    return Promise.reject(error);
  },
);

export default api;
