// Pedidos demo con la misma forma que pedirá el backend:
// Pedido(id, userId, items[{productoId, cantidad, precio}], total, estado, fecha).
export const mockOrders = [
  {
    id: 1,
    userId: 1,
    items: [
      { productoId: 1, cantidad: 10, precio: 28.5 },
      { productoId: 5, cantidad: 4, precio: 32.5 },
    ],
    total: 415.0,
    estado: "ENTREGADO",
    fecha: "2026-09-20T10:30:00",
  },
  {
    id: 2,
    userId: 1,
    items: [{ productoId: 4, cantidad: 2, precio: 68.9 }],
    total: 137.8,
    estado: "PENDIENTE",
    fecha: "2026-10-02T15:45:00",
  },
];
