"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Graph from "graphology";
import type Sigma from "sigma";

import { getServiciosProductos } from "@/services/servicios-productos";
import type { ServicioCatalogo } from "@/types/catalog";

type NodeType = "ambito" | "servicio" | "producto" | "perfil" | string;

type GraphNodeAttributes = {
  label: string;
  color: string;
  size: number;
  x: number;
  y: number;
  nodeType: NodeType;
  detail?: string;
};

type SelectedNode = GraphNodeAttributes & {
  id: string;
};

const TYPE_COLORS: Record<string, string> = {
  ambito: "#006341",
  servicio: "#7A003C",
  producto: "#005EB8",
  perfil: "#F2A900",
};

const FALLBACK_COLORS = ["#6D28D9", "#DC2626", "#0891B2", "#EA580C", "#4B5563"];

function getTypeColor(type: NodeType) {
  if (TYPE_COLORS[type]) {
    return TYPE_COLORS[type];
  }

  const hash = Array.from(type).reduce(
    (acc, char) => acc + char.charCodeAt(0),
    0,
  );

  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}

function groupByAmbito(servicios: ServicioCatalogo[]) {
  return servicios.reduce<Record<string, ServicioCatalogo[]>>(
    (acc, servicio) => {
      const key = servicio.ambito?.desAmbito ?? "Ambito no definido";
      acc[key] = [...(acc[key] ?? []), servicio];
      return acc;
    },
    {},
  );
}

function getCircularPosition(
  centerX: number,
  centerY: number,
  radius: number,
  index: number,
  total: number,
  startAngle = -Math.PI / 2,
) {
  const angle = startAngle + (Math.PI * 2 * index) / Math.max(total, 1);

  return {
    x: centerX + Math.cos(angle) * radius,
    y: centerY + Math.sin(angle) * radius,
  };
}

function buildGraph(
  servicios: ServicioCatalogo[],
  expandedServicioId: number | null,
) {
  const graph = new Graph<GraphNodeAttributes>();
  const grouped = Object.entries(groupByAmbito(servicios));
  let yCursor = 0;

  grouped.forEach(([ambitoNombre, serviciosAmbito], ambitoIndex) => {
    const ambitoId = `ambito-${serviciosAmbito[0]?.ambito?.idAmbito ?? ambitoIndex}`;
    const serviceRadius = Math.max(4.5, Math.sqrt(serviciosAmbito.length) * 2.6);
    const expandedServicio = serviciosAmbito.find(
      (servicio) => servicio.idServicio === expandedServicioId,
    );
    const productCount =
      expandedServicio?.productosServicio?.filter((producto) => !producto.eliminado)
        .length ?? 0;
    const productRadius = productCount > 0 ? Math.max(2.4, Math.sqrt(productCount) * 1.2) : 0;
    const groupRadius = serviceRadius + productRadius + 3;
    const ambitoX = 0;
    const ambitoY = yCursor + groupRadius;

    graph.mergeNode(ambitoId, {
      label: ambitoNombre,
      color: getTypeColor("ambito"),
      size: 16,
      x: ambitoX,
      y: ambitoY,
      nodeType: "ambito",
      detail: serviciosAmbito[0]?.ambito?.claveAmbito,
    });

    serviciosAmbito.forEach((servicio, serviceIndex) => {
      const servicioId = `servicio-${servicio.idServicio}`;
      const isExpanded = servicio.idServicio === expandedServicioId;
      const servicioPosition = getCircularPosition(
        ambitoX,
        ambitoY,
        serviceRadius,
        serviceIndex,
        serviciosAmbito.length,
      );

      graph.mergeNode(servicioId, {
        label: servicio.nombre,
        color: getTypeColor("servicio"),
        size: isExpanded ? 17 : 12,
        x: servicioPosition.x,
        y: servicioPosition.y,
        nodeType: "servicio",
        detail: servicio.identificador,
      });
      graph.mergeEdge(ambitoId, servicioId, {
        color: "#A7C7B8",
        size: 1.4,
      });

      const productos =
        isExpanded
          ? (servicio.productosServicio?.filter(
              (producto) => !producto.eliminado,
            ) ?? [])
          : [];
      productos.forEach((producto, productIndex) => {
        const productoId = `producto-${producto.idProductoServicio}`;
        const productoPosition = getCircularPosition(
          servicioPosition.x,
          servicioPosition.y,
          productRadius,
          productIndex,
          productos.length,
          Math.PI / 6,
        );

        graph.mergeNode(productoId, {
          label: producto.nombre,
          color: getTypeColor("producto"),
          size: producto.subproducto ? 7 : 9,
          x: productoPosition.x,
          y: productoPosition.y,
          nodeType: "producto",
          detail: producto.claveProductoServicio,
        });
        graph.mergeEdge(servicioId, productoId, {
          color: "#B8C7D9",
          size: 1,
        });

        const perfiles =
          producto.perfilesProducto?.filter((perfil) => !perfil.eliminado) ??
          [];
        perfiles.forEach((perfil, perfilIndex) => {
          const perfilId = `perfil-${producto.idProductoServicio}-${perfil.idPerfilProducto}`;
          const perfilPosition = getCircularPosition(
            productoPosition.x,
            productoPosition.y,
            0.9,
            perfilIndex,
            perfiles.length,
            Math.PI / 4,
          );

          graph.mergeNode(perfilId, {
            label: perfil.nombre,
            color: getTypeColor("perfil"),
            size: 6,
            x: perfilPosition.x,
            y: perfilPosition.y,
            nodeType: "perfil",
            detail: perfil.clavePerfilProducto,
          });
          graph.mergeEdge(productoId, perfilId, {
            color: "#E8D39F",
            size: 0.8,
          });
        });
      });
    });

    yCursor += groupRadius * 2 + 5;
  });

  return graph;
}

export default function ServiciosGraph() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const graphSectionRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<Sigma<GraphNodeAttributes> | null>(null);
  const [servicios, setServicios] = useState<ServicioCatalogo[]>([]);
  const [selectedAmbito, setSelectedAmbito] = useState("todos");
  const [selectedNode, setSelectedNode] = useState<SelectedNode | null>(null);
  const [expandedServicioId, setExpandedServicioId] = useState<number | null>(
    null,
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getServiciosProductos()
      .then(setServicios)
      .catch((requestError: Error) => setError(requestError.message))
      .finally(() => setIsLoading(false));
  }, []);

  const ambitos = useMemo(
    () => Object.keys(groupByAmbito(servicios)).sort(),
    [servicios],
  );

  const visibleServicios = useMemo(() => {
    if (selectedAmbito === "todos") {
      return servicios;
    }

    return servicios.filter(
      (servicio) => servicio.ambito?.desAmbito === selectedAmbito,
    );
  }, [selectedAmbito, servicios]);

  const stats = useMemo(() => {
    const productos = visibleServicios.flatMap(
      (servicio) => servicio.productosServicio ?? [],
    );
    const perfiles = productos.flatMap(
      (producto) => producto.perfilesProducto ?? [],
    );

    return {
      ambitos: new Set(
        visibleServicios.map((servicio) => servicio.ambito?.desAmbito),
      ).size,
      servicios: visibleServicios.length,
      productos: productos.filter((producto) => !producto.eliminado).length,
      perfiles: perfiles.filter((perfil) => !perfil.eliminado).length,
    };
  }, [visibleServicios]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === graphSectionRef.current);

      window.setTimeout(() => {
        rendererRef.current?.resize();
      }, 100);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    if (!graphSectionRef.current) {
      return;
    }

    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }

    await graphSectionRef.current.requestFullscreen();
  };

  useEffect(() => {
    if (!containerRef.current || isLoading || error) {
      return;
    }

    let isDisposed = false;
    rendererRef.current?.kill();
    const graph = buildGraph(visibleServicios, expandedServicioId);

    void import("sigma").then(({ default: SigmaRenderer }) => {
      if (isDisposed || !containerRef.current) {
        return;
      }

      const renderer = new SigmaRenderer(graph, containerRef.current);
      rendererRef.current = renderer;

      renderer.on("clickNode", ({ node }) => {
        const attributes = graph.getNodeAttributes(node);
        setSelectedNode({ id: node, ...attributes });

        if (attributes.nodeType === "servicio") {
          setExpandedServicioId(Number(node.replace("servicio-", "")));
        }
      });

      renderer.getCamera().animatedReset({ duration: 500 });
    });

    return () => {
      isDisposed = true;
      rendererRef.current?.kill();
      rendererRef.current = null;
    };
  }, [error, expandedServicioId, isLoading, visibleServicios]);

  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div
        ref={graphSectionRef}
        className="overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-2xl shadow-slate-200/70 fullscreen:rounded-none fullscreen:border-0"
      >
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#006341]">
              Mapa institucional
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-slate-950">
              Ambitos, servicios y productos
            </h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="flex flex-col gap-2 text-sm font-semibold text-slate-700">
              Filtrar por ambito
              <select
                className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#006341] focus:ring-4 focus:ring-[#006341]/10"
                value={selectedAmbito}
                onChange={(event) => {
                  setSelectedAmbito(event.target.value);
                  setSelectedNode(null);
                  setExpandedServicioId(null);
                }}
              >
                <option value="todos">Todos los ambitos</option>
                {ambitos.map((ambito) => (
                  <option key={ambito} value={ambito}>
                    {ambito}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className="rounded-2xl bg-[#006341] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#004D34] focus:outline-none focus:ring-4 focus:ring-[#006341]/20"
              onClick={toggleFullscreen}
            >
              {isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
            </button>
          </div>
        </div>

        <div
          className={`relative bg-[#F6F8F7] ${
            isFullscreen ? "h-[calc(100vh-7.5rem)] min-h-0" : "h-[65vh] min-h-[32rem]"
          }`}
        >
          {isLoading ? (
            <div className="grid h-full place-items-center text-sm font-semibold text-slate-500">
              Cargando catalogo de servicios...
            </div>
          ) : error ? (
            <div className="grid h-full place-items-center px-6 text-center text-sm font-semibold text-red-700">
              {error}
            </div>
          ) : (
            <div ref={containerRef} className="h-full w-full" />
          )}
          {!isLoading && !error ? (
            <div className="pointer-events-none absolute bottom-4 left-4 rounded-2xl bg-white/90 px-4 py-3 text-xs font-semibold text-slate-600 shadow-lg shadow-slate-300/60">
              Haz clic en un servicio para mostrar sus productosServicio.
            </div>
          ) : null}
        </div>
      </div>

      <aside className="space-y-5">
        <div className="rounded-[2rem] border border-white/70 bg-white p-5 shadow-xl shadow-slate-200/70">
          <h3 className="text-lg font-semibold text-slate-950">Resumen</h3>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {Object.entries(stats).map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-slate-50 p-4">
                <p className="text-2xl font-bold text-slate-950">{value}</p>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[2rem] border border-white/70 bg-white p-5 shadow-xl shadow-slate-200/70">
          <h3 className="text-lg font-semibold text-slate-950">Leyenda</h3>
          <div className="mt-4 space-y-3">
            {Object.entries(TYPE_COLORS).map(([type, color]) => (
              <div
                key={type}
                className="flex items-center gap-3 text-sm font-medium capitalize text-slate-700"
              >
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: color }}
                />
                {type}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[2rem] border border-white/70 bg-white p-5 shadow-xl shadow-slate-200/70">
          <h3 className="text-lg font-semibold text-slate-950">
            Nodo seleccionado
          </h3>
          {selectedNode ? (
            <div className="mt-4 space-y-3">
              <span
                className="inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide text-white"
                style={{ backgroundColor: selectedNode.color }}
              >
                {selectedNode.nodeType}
              </span>
              <p className="text-base font-semibold text-slate-950">
                {selectedNode.label}
              </p>
              {selectedNode.detail ? (
                <p className="text-sm text-slate-500">{selectedNode.detail}</p>
              ) : null}
            </div>
          ) : (
            <p className="mt-4 text-sm leading-6 text-slate-500">
              Selecciona un nodo de la grafica para consultar su identificador o
              clave.
            </p>
          )}
        </div>
      </aside>
    </section>
  );
}
