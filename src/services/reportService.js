import api, { apiErrorMessage, rethrow } from './api';

function apiError(e) {
  const err = new Error(apiErrorMessage(e));
  err.status = e.response.status;
  throw err;
}

// Reportes del dashboard (solo ADMIN, sin fallback mock).
export async function getResumen() {
  try {
    const { data } = await api.get('/reportes/resumen');
    return { ok: true, source: 'api', resumen: data };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}

export async function getTopProductos(limite = 5) {
  try {
    const { data } = await api.get('/reportes/top-productos', {
      params: { limite },
    });
    return { ok: true, source: 'api', items: data };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}

export async function getVentasPorDia(dias = 7) {
  try {
    const { data } = await api.get('/reportes/ventas-por-dia', {
      params: { dias },
    });
    return { ok: true, source: 'api', items: data };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}

// Ventas filtrables para el módulo de reportes (solo ADMIN).
// Filtros opcionales: canal ('TIENDA'|'ONLINE'), vendedorId.
// Responde { cantidad, total, pedidos } excluyendo CANCELADO.
export async function getVentas({ canal, vendedorId } = {}) {
  try {
    const params = {};
    if (canal) params.canal = canal;
    if (vendedorId) params.vendedorId = vendedorId;
    const { data } = await api.get('/reportes/ventas', { params });
    return { ok: true, source: 'api', ...data };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}
