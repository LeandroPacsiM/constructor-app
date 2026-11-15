import { useCallback, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import { colors, spacing, radius } from "../../theme/colors";
import { CONTENT_MAX_WIDTH } from "../../theme/responsive";
import { getVentas } from "../../services/reportService";
import { listUsers } from "../../services/userService";
import { getProductos } from "../../services/productService";
import AdminGuard from "../../components/AdminGuard";
import LoadingState from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import AppButton from "../../components/AppButton";
import StatCard from "../../components/StatCard";

// Reportes (solo ADMIN): ventas totales (tienda + online), por vendedor y solo
// online, con PDF para compartir/guardar. El backend excluye CANCELADO.
const MODES = [
  { id: "todas", label: "Todas" },
  { id: "vendedor", label: "Por vendedor" },
  { id: "online", label: "Solo online" },
];

function formatFecha(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" });
}

function productName(id, names) {
  return names?.get(id) ?? `Producto #${id}`;
}

function tituloReporte(mode, vendedorNombre) {
  if (mode === "vendedor") return `Ventas de ${vendedorNombre || "vendedor"}`;
  if (mode === "online") return "Ventas online";
  return "Ventas totales (tienda + online)";
}

function buildHtml({ titulo, data, names }) {
  const filas = (data?.pedidos || [])
    .map((o) => {
      const quien =
        o.canal === "TIENDA"
          ? `Vendedor: ${o.vendedor || "—"} · Cliente: ${o.clienteNombre || "Consumidor final"}`
          : `Cliente: ${o.cliente || o.clienteNombre || "—"}`;
      const items = (o.items || [])
        .map(
          (it) =>
            `<li>${it.cantidad} × ${productName(it.productoId, names)} — S/ ${Number(it.precio).toFixed(2)}</li>`,
        )
        .join("");
      return `<tr><td>#${o.id}</td><td>${formatFecha(o.fecha)}</td><td>${o.canal}</td><td>${quien}</td><td>S/ ${Number(o.total).toFixed(2)}</td></tr>
      <tr class="detalle"><td></td><td colspan="4"><ul>${items}</ul></td></tr>`;
    })
    .join("");
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
  <style>body{font-family:sans-serif;color:#222}h1{font-size:20px}table{width:100%;border-collapse:collapse;font-size:12px}
  th,td{border:1px solid #ccc;padding:6px;text-align:left}th{background:#0F4761;color:#fff}
  .detalle td{border-top:none;color:#555}ul{margin:4px 0;padding-left:18px}.totales{margin:12px 0;font-size:14px}</style>
  </head><body>
  <h1>El Constructor · ${titulo}</h1>
  <p>Generado: ${new Date().toLocaleString("es-PE")}</p>
  <p class="totales"><strong>Pedidos:</strong> ${data?.cantidad ?? 0} &nbsp; <strong>Total:</strong> S/ ${Number(data?.total || 0).toFixed(2)}</p>
  <table><thead><tr><th>Pedido</th><th>Fecha</th><th>Canal</th><th>Detalle</th><th>Total</th></tr></thead>
  <tbody>${filas || '<tr><td colspan="5">Sin ventas.</td></tr>'}</tbody></table>
  </body></html>`;
}

export default function ReportsScreen({ user, onSessionExpired }) {
  const [mode, setMode] = useState("todas");
  const [vendedores, setVendedores] = useState([]);
  const [vendedorId, setVendedorId] = useState(null);
  const [data, setData] = useState(null); // {cantidad, total, pedidos}
  const [names, setNames] = useState(new Map());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mounted = useRef(false);
  const isAdmin = user?.rol === "ADMIN";

  async function load(nextMode = mode, nextVendedor = vendedorId) {
    setError("");
    try {
      const params =
        nextMode === "vendedor"
          ? { vendedorId: nextVendedor }
          : nextMode === "online"
            ? { canal: "ONLINE" }
            : {};
      const [res, prods, users] = await Promise.all([
        getVentas(params),
        getProductos({}),
        nextMode === "vendedor" && vendedores.length === 0 ? listUsers() : null,
      ]);
      if (!mounted.current) return;
      setData({ cantidad: res.cantidad, total: res.total, pedidos: res.pedidos });
      setNames(new Map(prods.items.map((p) => [p.id, p.nombre])));
      if (users) {
        const sellers = users.items.filter(
          (u) => (u.rol === "STAFF" || u.rol === "ADMIN") && u.activo !== false,
        );
        setVendedores(sellers);
        if (!nextVendedor && sellers.length > 0) {
          setVendedorId(sellers[0].id);
          load("vendedor", sellers[0].id);
          return;
        }
      }
    } catch (e) {
      if (!mounted.current) return;
      if (e.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }
      setError(e.message || "No se pudo cargar el reporte.");
    } finally {
      if (mounted.current) setLoading(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      mounted.current = true;
      if (isAdmin) {
        load();
      } else {
        setLoading(false);
      }
      return () => {
        mounted.current = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- recarga al enfocar
    }, [isAdmin]),
  );

  function pickMode(m) {
    setMode(m);
    setLoading(true);
    setData(null);
    load(m, vendedorId);
  }

  function pickVendedor(id) {
    setVendedorId(id);
    setLoading(true);
    setData(null);
    load("vendedor", id);
  }

  const split = useMemo(() => {
    if (mode !== "todas" || !data) return null;
    const tienda = (data.pedidos || []).filter((o) => o.canal === "TIENDA");
    const online = (data.pedidos || []).filter((o) => o.canal !== "TIENDA");
    const sum = (xs) => xs.reduce((s, o) => s + Number(o.total || 0), 0);
    return {
      tienda: { n: tienda.length, total: sum(tienda) },
      online: { n: online.length, total: sum(online) },
    };
  }, [mode, data]);

  const vendedorNombre = useMemo(
    () => vendedores.find((v) => v.id === vendedorId)?.nombre,
    [vendedores, vendedorId],
  );

  async function onPdf() {
    if (busy || !data) return;
    if (Platform.OS === "web") {
      setError("El PDF está disponible en la app del celular.");
      return;
    }
    if (!(await Sharing.isAvailableAsync())) {
      setError("Este dispositivo no permite compartir archivos.");
      return;
    }
    setBusy(true);
    setError("");
    let pdfUri = "";
    try {
      const html = buildHtml({ titulo: tituloReporte(mode, vendedorNombre), data, names });
      const { uri } = await Print.printToFileAsync({ html });
      pdfUri = uri;
      const opciones = {
        UTI: ".pdf",
        mimeType: "application/pdf",
        dialogTitle: "Reporte de ventas",
      };
      // 1) Flujo oficial: compartir el PDF directo.
      try {
        await Sharing.shareAsync(uri, opciones);
        return;
      } catch {
        // 2) Copia al caché y comparte la copia.
        const destino = new File(Paths.cache, `reporte-ventas-${mode}-${Date.now()}.pdf`);
        await new File(uri).copy(destino);
        await Sharing.shareAsync(destino.uri, opciones);
      }
    } catch (e) {
      setError(`No se pudo compartir el PDF (${pdfUri || "sin archivo"}): ${e.message || e}`);
    } finally {
      setBusy(false);
    }
  }

  function renderItem({ item }) {
    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Text style={styles.orderId}>Pedido #{item.id}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeTxt}>{item.canal}</Text>
          </View>
        </View>
        <Text style={styles.cliente}>
          {item.canal === "TIENDA"
            ? `Vendedor: ${item.vendedor || "—"} · ${item.clienteNombre || "Consumidor final"}`
            : `${item.cliente || item.clienteNombre || "Consumidor final"}`}
          {" · "}
          {formatFecha(item.fecha)}
        </Text>
        <Text style={styles.total}>Total: S/ {Number(item.total).toFixed(2)}</Text>
      </View>
    );
  }

  const firstLoad = loading && !data;

  return (
    <AdminGuard user={user} title="Reportes">
      <View style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Reportes</Text>
            <Text style={styles.subtitle}>Ventas excluyendo cancelados</Text>
          </View>
          <MaterialIcons name="assessment" size={28} color={colors.primary} />
        </View>

        <View style={styles.chipsWrap}>
          {MODES.map((m) => (
            <TouchableOpacity
              key={m.id}
              style={[styles.chip, mode === m.id && styles.chipOn]}
              onPress={() => mode !== m.id && pickMode(m.id)}
              activeOpacity={0.8}
            >
              <Text style={[styles.chipTxt, mode === m.id && styles.chipTxtOn]}>
                {m.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {mode === "vendedor" && (
          <>
            <Text style={styles.filterLabel}>Vendedor</Text>
            <View style={styles.chipsWrap}>
              {vendedores.map((v) => (
                <TouchableOpacity
                  key={v.id}
                  style={[styles.chip, vendedorId === v.id && styles.chipOn]}
                  onPress={() => vendedorId !== v.id && pickVendedor(v.id)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.chipTxt, vendedorId === v.id && styles.chipTxtOn]}>
                    {v.nombre}
                  </Text>
                </TouchableOpacity>
              ))}
              {vendedores.length === 0 && !loading && (
                <Text style={styles.hint}>No hay vendedores activos.</Text>
              )}
            </View>
          </>
        )}

        {!!error && <Text style={styles.error}>{error}</Text>}

        {firstLoad ? (
          <LoadingState message="Cargando reporte…" />
        ) : (
          <>
            <View style={styles.statsRow}>
              <StatCard
                icon="receipt-long"
                value={data?.cantidad ?? 0}
                label="Pedidos"
                style={styles.stat}
              />
              <StatCard
                icon="payments"
                value={`S/ ${Number(data?.total || 0).toFixed(2)}`}
                label="Total"
                style={styles.stat}
              />
            </View>
            {!!split && (
              <Text style={styles.split}>
                Tienda: {split.tienda.n} · S/ {split.tienda.total.toFixed(2)} · Online:{" "}
                {split.online.n} · S/ {split.online.total.toFixed(2)}
              </Text>
            )}

            <FlatList
              data={data?.pedidos || []}
              keyExtractor={(o) => String(o.id)}
              renderItem={renderItem}
              contentContainerStyle={styles.list}
              ListEmptyComponent={
                <EmptyState icon="assessment" message="No hay ventas con ese filtro." />
              }
            />

            <AppButton
              title="Generar PDF"
              loadingTitle="Generando PDF…"
              loading={busy}
              disabled={!data || data.cantidad === 0}
              onPress={onPdf}
            />
          </>
        )}
      </View>
    </AdminGuard>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: 48,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  title: { fontSize: 22, fontWeight: "700", color: colors.primary },
  subtitle: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  filterLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textMuted,
    marginBottom: 4,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTxt: { fontSize: 12, fontWeight: "600", color: colors.textMuted },
  chipTxtOn: { color: "#fff" },
  statsRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.sm },
  stat: { minWidth: 0 },
  split: { fontSize: 12, color: colors.textMuted, marginBottom: spacing.sm },
  hint: { fontSize: 12, color: colors.placeholder },
  list: { gap: spacing.md, paddingBottom: spacing.sm },
  card: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  orderId: { fontSize: 15, fontWeight: "700", color: colors.text },
  badge: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeTxt: { fontSize: 11, fontWeight: "700", color: "#fff" },
  cliente: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  total: { fontSize: 15, fontWeight: "700", color: colors.accent, marginTop: 4 },
  error: { color: colors.accent, fontSize: 13, marginBottom: spacing.sm },
});
