import api, { apiErrorMessage, rethrow } from './api';
import { USE_MOCK_FALLBACK } from '../config';
import { mockOrders } from '../data/mockOrders';
import { mockProducts } from '../data/mockProducts';

function apiError(e) {
  const err = new Error(apiErrorMessage(e));
  err.status = e.response.status;
  throw err;
}

// Normaliza el pedido para la UI (la API puede no traer cliente en mocks
// viejos y los números llegan como string en algunos casos).
function sanitizePedido(o = {}) {
  const items = Array.isArray(o.items) ? o.items : [];
  return {
    id: o.id,
    userId: o.userId ?? null,
    cliente: o.cliente ?? null,
    documento: o.documento ?? null,
    clienteNombre: o.clienteNombre ?? null,
    canal: o.canal ?? 'ONLINE',
    vendedorId: o.vendedorId ?? null,
    vendedor: o.vendedor ?? null,
    codigoRecojo: o.codigoRecojo ?? null,
    items: items.map((it) => ({
      productoId: it.productoId,
      cantidad: Number(it.cantidad) || 0,
      precio: Number(it.precio) || 0,
    })),
    total: Number(o.total) || 0,
    estado: String(o.estado ?? 'PENDIENTE'),
    fecha: o.fecha,
  };
}


let createdMock = [];
let nextMockId = 100;


export async function getPedidos(userId) {
  try {
    const { data } = await api.get('/pedidos', { params: { userId } });
    return { ok: true, source: 'api', items: data.map(sanitizePedido) };
  } catch (e) {
    if (e.response) apiError(e);
    if (!USE_MOCK_FALLBACK) rethrow(e);
    const items = [
      ...createdMock.filter((o) => o.userId === userId),
      ...mockOrders.filter((o) => o.userId === userId),
    ]
      .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
      .map(sanitizePedido);
    return { ok: true, source: 'mock', items };
  }
}


export async function crearPedido({ userId, items }) {
  try {
    const { data } = await api.post('/pedidos', { userId, items });
    return { ok: true, source: 'api', pedido: sanitizePedido(data) };
  } catch (e) {
    if (e.response) apiError(e);
    if (!USE_MOCK_FALLBACK) rethrow(e);
    const fullItems = items.map((it) => {
      const p = mockProducts.find((m) => m.id === it.productoId);
      if (!p) throw new Error(`Producto ${it.productoId} no existe (mock).`);
      return { productoId: p.id, cantidad: it.cantidad, precio: p.precio };
    });
    const total = fullItems.reduce((s, it) => s + it.precio * it.cantidad, 0);
    const pedido = {
      id: nextMockId++,
      userId,
      items: fullItems,
      total: Math.round(total * 100) / 100,
      estado: 'PENDIENTE',
      fecha: new Date().toISOString(),
    };
    createdMock.unshift(pedido);
    return { ok: true, source: 'mock', pedido: sanitizePedido(pedido) };
  }
}

// ---- Administración (solo ADMIN, sin fallback mock) ----

export const ESTADOS_PEDIDO = [
  'PENDIENTE',
  'CONFIRMADO',
  'EN_PREPARACION',
  'LISTO_PARA_RECOGER',
  'ENVIADO',
  'ENTREGADO',
  'CANCELADO',
];

export async function getAllPedidos() {
  try {
    const { data } = await api.get('/pedidos/todos');
    return { ok: true, source: 'api', items: data.map(sanitizePedido) };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}

export async function setPedidoEstado(id, estado) {
  try {
    const { data } = await api.patch(`/pedidos/${id}/estado`, { estado });
    return { ok: true, source: 'api', pedido: sanitizePedido(data) };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}

// ---- STAFF: caja y recojo (sin fallback mock) ----

// Venta de mostrador: el backend calcula total y descuenta stock.
export async function crearVentaTienda({ clienteNombre, items }) {
  try {
    const { data } = await api.post('/pedidos/tienda', {
      clienteNombre: clienteNombre?.trim() || null,
      items,
    });
    return { ok: true, source: 'api', pedido: sanitizePedido(data) };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}

export async function getPedidosOnline() {
  try {
    const { data } = await api.get('/pedidos/online');
    return { ok: true, source: 'api', items: data.map(sanitizePedido) };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}

export async function getPedidosTienda() {
  try {
    const { data } = await api.get('/pedidos/tienda');
    return { ok: true, source: 'api', items: data.map(sanitizePedido) };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}

export async function buscarRecojo(codigo) {
  try {
    const { data } = await api.get(
      `/pedidos/recojo/${encodeURIComponent(String(codigo).trim().toUpperCase())}`,
    );
    return { ok: true, source: 'api', pedido: sanitizePedido(data) };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}

export async function entregarRecojo(codigo) {
  try {
    const { data } = await api.post('/pedidos/recojo/entregar', {
      codigo: String(codigo).trim().toUpperCase(),
    });
    return { ok: true, source: 'api', pedido: sanitizePedido(data) };
  } catch (e) {
    if (e.response) apiError(e);
    rethrow(e);
  }
}
