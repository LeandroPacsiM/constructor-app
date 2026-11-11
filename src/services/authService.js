import api, { apiErrorMessage, rethrow } from "./api";
import { USE_MOCK_FALLBACK } from "../config";
import { mockUsers } from "../data/mockUsers";
import { saveSession } from "./storageService";

export async function login(documento, clave) {
  const doc = documento.trim();
  try {
    const { data } = await api.post("/usuarios/login", {
      documento: doc,
      clave,
    });

    await saveSession(data.token, data.user);
    return { ok: true, source: "api", ...data };
  } catch (e) {
    if (e.response) {
      const err = new Error(apiErrorMessage(e));
      err.status = e.response.status;
      throw err;
    }
    if (!USE_MOCK_FALLBACK) rethrow(e);
    const found = mockUsers.find(
      (u) => u.documento === doc && u.clave === clave,
    );
    if (!found)
      throw new Error(
        "Credenciales inválidas (mock). Prueba cliente@test.com / 123456",
      );
    const { clave: _omit, ...user } = found;
    const token = `mock-token-${user.id}`;
    await saveSession(token, user);
    return { ok: true, source: "mock", token, user };
  }
}

export async function register({ nombre, documento, clave }) {
  const body = {
    nombre: nombre.trim(),
    documento: documento.trim(),
    clave,
    rol: "CLIENTE",
  };
  try {
    const { data } = await api.post("/usuarios", body);
    return { ok: true, source: "api", user: data };
  } catch (e) {
    if (e.response) {
      const err = new Error(apiErrorMessage(e));
      err.status = e.response.status;
      throw err;
    }
    if (!USE_MOCK_FALLBACK) rethrow(e);
    throw new Error(
      "Sin conexión: el registro necesita la API real (mock no registra).",
    );
  }
}

export async function changePassword({ actual, nueva }) {
  try {
    const { data } = await api.patch("/usuarios/password", { actual, nueva });
    return {
      ok: true,
      source: "api",
      message: data.message || "Contraseña actualizada",
    };
  } catch (e) {
    if (e.response) {
      const err = new Error(apiErrorMessage(e));
      err.status = e.response.status;
      throw err;
    }
    if (!USE_MOCK_FALLBACK) rethrow(e);
    throw new Error("Sin conexión: el cambio de clave necesita la API real.");
  }
}
