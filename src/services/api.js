import axios from 'axios';
import { API_URL, API_TIMEOUT } from '../config';
import { getSession, clearSession } from './storageService';

// eslint-disable-next-line import/no-named-as-default-member -- axios expone create como miembro del default export
const api = axios.create({ baseURL: API_URL, timeout: API_TIMEOUT });

api.interceptors.request.use(async (config) => {
  const { token } = await getSession();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});


api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error?.response?.status === 401) {
      try {
        await clearSession();
      } catch {
        
      }
    }
    return Promise.reject(error);
  },
);


export function apiErrorMessage(e) {
  if (!e?.response) {
    return 'Sin conexión al servidor. Revisa tu red e intenta de nuevo.';
  }
  return e?.response?.data?.message || e.message || 'Error de red.';
}

// Relanza errores sin respuesta (red/timeout) con mensaje en español.
// Los errores con respuesta se devuelven tal cual para no romper e.status.
export function rethrow(e) {
  if (e?.response) throw e;
  throw new Error(apiErrorMessage(e));
}

export default api;
