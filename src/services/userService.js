import { Platform } from 'react-native';
import api, { apiErrorMessage, rethrow } from './api';
import { USE_MOCK_FALLBACK } from '../config';
import { mockUsers } from '../data/mockUsers';
import { saveSession, getSession } from './storageService';


function apiError(e) {
  const err = new Error(apiErrorMessage(e));
  err.status = e.response.status;
  throw err;
}


export async function recoverClave({ documento, nueva }) {
  try {
    const { data } = await api.post('/usuarios/recuperar', {
      documento: documento.trim(),
      nueva,
    });
    return { ok: true, source: 'api', message: data.message };
  } catch (e) {
    if (e.response) apiError(e);
    if (!USE_MOCK_FALLBACK) rethrow(e);
    throw new Error('Sin conexión: recuperar la clave necesita la API real.');
  }
}


export async function updatePerfil({ nombre }) {
  try {
    const { data } = await api.put('/usuarios/perfil', { nombre: nombre.trim() });
    const { token } = await getSession();
    await saveSession(token, data);
    return { ok: true, source: 'api', user: data };
  } catch (e) {
    if (e.response) apiError(e);
    if (!USE_MOCK_FALLBACK) rethrow(e);
    throw new Error('Sin conexión: editar el perfil necesita la API real.');
  }
}


export async function uploadFoto(uri, asset) {
  try {
    const form = new FormData();
    if (Platform.OS === 'web') {
      // En web el picker entrega un blob:/data: URI; el backend espera un archivo.
      const blob = await (await fetch(uri)).blob();
      form.append('file', blob, asset?.fileName || 'foto.jpg');
    } else {
      form.append('file', {
        uri,
        name: asset?.fileName || 'foto.jpg',
        type: asset?.mimeType || 'image/jpeg',
      });
    }
    const { data } = await api.post('/usuarios/foto', form, {
      // En web el navegador debe poner el boundary; en nativo se fija a mano.
      headers:
        Platform.OS === 'web'
          ? undefined
          : { 'Content-Type': 'multipart/form-data' },
    });
    const { token, user } = await getSession();
    
    const updated = { ...(user || {}), foto: data.imagen, fotoTs: Date.now() };
    await saveSession(token, updated);
    return { ok: true, source: 'api', imagen: data.imagen, user: updated };
  } catch (e) {
    if (e.response) apiError(e);
    if (!USE_MOCK_FALLBACK) rethrow(e);
    throw new Error('Sin conexión: subir la foto necesita la API real.');
  }
}

// ---- Administración (solo ADMIN) ----

export async function getMe() {
  try {
    const { data } = await api.get('/usuarios/me');
    const { token } = await getSession();
    await saveSession(token, data);
    return { ok: true, source: 'api', user: data };
  } catch (e) {
    if (e.response) apiError(e);
    // Sin red: se sigue con la sesión guardada (la app la valida al volver la red).
    const { user } = await getSession();
    if (user) return { ok: true, source: 'cache', user };
    rethrow(e);
  }
}

export async function listUsers() {
  try {
    const { data } = await api.get('/usuarios');
    return { ok: true, source: 'api', items: data };
  } catch (e) {
    if (e.response) apiError(e);
    if (!USE_MOCK_FALLBACK) rethrow(e);
    return { ok: true, source: 'mock', items: mockUsers };
  }
}

export async function getUserById(id) {
  try {
    const { data } = await api.get(`/usuarios/${id}`);
    return { ok: true, source: 'api', user: data };
  } catch (e) {
    if (e.response) apiError(e);
    if (!USE_MOCK_FALLBACK) rethrow(e);
    const found = mockUsers.find((u) => u.id === Number(id));
    if (!found) throw new Error('Usuario no existe (mock).');
    return { ok: true, source: 'mock', user: found };
  }
}

export async function changeUserRole(id, rol) {
  try {
    const { data } = await api.patch(`/usuarios/${id}/rol`, { rol });
    return { ok: true, source: 'api', user: data };
  } catch (e) {
    if (e.response) apiError(e);
    if (!USE_MOCK_FALLBACK) rethrow(e);
    throw new Error('Sin conexión: cambiar el rol necesita la API real.');
  }
}

export async function setUserActive(id, activo) {
  try {
    const { data } = await api.patch(`/usuarios/${id}/estado`, { activo });
    return { ok: true, source: 'api', user: data };
  } catch (e) {
    if (e.response) apiError(e);
    if (!USE_MOCK_FALLBACK) rethrow(e);
    throw new Error('Sin conexión: cambiar el estado necesita la API real.');
  }
}
