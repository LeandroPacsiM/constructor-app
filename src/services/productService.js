import api, { apiErrorMessage, rethrow } from "./api";
import { API_URL, USE_MOCK_FALLBACK } from "../config";
import { mockProducts } from "../data/mockProducts";

export async function getProductos({ q = "", categoria = "", inactivos = false } = {}) {
  try {
    const { data } = await api.get("/productos", {
      params: { q, categoria, inactivos },
    });
    return { ok: true, source: "api", items: sanitizeList(unwrap(data)) };
  } catch (e) {
    if (e.response) {
      const err = new Error(apiErrorMessage(e));
      err.status = e.response.status;
      throw err;
    }
    if (!USE_MOCK_FALLBACK) rethrow(e);
    const query = String(q ?? "")
      .trim()
      .toLowerCase();
    const cat = String(categoria ?? "")
      .trim()
      .toLowerCase();
    const items = sanitizeList(mockProducts).filter(
      (p) =>
        p.activo !== false &&
        (!query || p.nombre.toLowerCase().includes(query)) &&
        (!cat || p.categoria.toLowerCase() === cat),
    );
    return { ok: true, source: "mock", items };
  }
}

function unwrap(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.content)) return data.content;
  if (data && Array.isArray(data.items)) return data.items;
  if (data && Array.isArray(data.data)) return data.data;
  return [];
}

export function sanitizeProducto(p = {}) {
  return {
    id: p.id,
    nombre: String(p.nombre ?? ""),
    precio: Number.isFinite(Number(p.precio)) ? Number(p.precio) : 0,
    stock: Number.isFinite(Number(p.stock)) ? Number(p.stock) : 0,
    categoria: String(p.categoria ?? ""),
    imagen: rehostImagen(p.imagen),
    activo: p.activo !== false,
  };
}

export function rehostImagen(url) {
  if (!url || typeof url !== "string") return null;
  try {
    const img = new URL(url);
    const base = new URL(API_URL);

    if (img.host !== base.host) {
      img.protocol = base.protocol;
      img.host = base.host;
      return img.toString();
    }
    return url;
  } catch {
    return url;
  }
}

function sanitizeList(list) {
  return list.map(sanitizeProducto);
}

function apiError(e) {
  const err = new Error(apiErrorMessage(e));
  err.status = e.response.status;
  throw err;
}

// ---- Administración (solo ADMIN, sin fallback mock) ----

export async function createProduct({ nombre, precio, stock, categoria, imagen }) {
  try {
    const { data } = await api.post('/productos', {
      nombre: nombre.trim(),
      precio: Number(precio),
      stock: Number(stock),
      categoria: categoria.trim(),
      imagen: imagen?.trim() ? imagen.trim() : null,
    });
    return { ok: true, source: 'api', item: sanitizeProducto(data) };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}

export async function updateProduct(id, { nombre, precio, stock, categoria, imagen }) {
  try {
    const { data } = await api.put(`/productos/${id}`, {
      nombre: nombre.trim(),
      precio: Number(precio),
      stock: Number(stock),
      categoria: categoria.trim(),
      imagen: imagen?.trim() ? imagen.trim() : null,
    });
    return { ok: true, source: 'api', item: sanitizeProducto(data) };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}

export async function setProductActive(id, activo) {
  try {
    const { data } = await api.patch(`/productos/${id}/estado`, { activo });
    return { ok: true, source: 'api', item: sanitizeProducto(data) };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}
