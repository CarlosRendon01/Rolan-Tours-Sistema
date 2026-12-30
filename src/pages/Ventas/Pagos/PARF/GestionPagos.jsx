import Select from "../../../../components/ui/Select.jsx";
import DataTable from "../../../../components/ui/DataTable.jsx";
import { lazyDialog } from "../../../../components/ui/lazyDialog.jsx";
import { mostrarAviso } from '../../../../utils/dialogos.js';
import { useState, useMemo, useReducer, useEffect, useCallback } from 'react';
import axios from "axios";
import {
  Search,
  Edit,
  Eye,
  ChevronLeft,
  ChevronRight,
  Trash2,
  CreditCard,
  Plus,
  FileText,
  BarChart3,
  CheckCircle,
  AlertCircle,
  Filter,
  RotateCcw,
  Coins,
  Receipt,
} from "lucide-react";
import "./GestionPagos.css";
const ModalVerAbono = lazyDialog(() => import("../ModalesAbonos/ModalVerAbono"));
const ModalEditarAbono = lazyDialog(() => import("../ModalesAbonos/ModalEditarAbono"));
const ModalNuevoPago = lazyDialog(() => import("../ModalesAbonos/ModalNuevoPago"));
const ModalAgregarAbono = lazyDialog(() => import("../ModalesAbonos/ModalAgregarAbono"));
const ModalReciboAbono = lazyDialog(() => import("../ModalesAbonos/ModalReciboAbono"));
const ModalFacturaAbono = lazyDialog(() => import("../ModalesAbonos/ModalFacturaAbono"));
const ModalReactivarPago = lazyDialog(() => import("../Modales/ModalReactivarPago"));
const ModalEliminarDefinitivo = lazyDialog(() => import("../Modales/ModalEliminarDefinitivo"));
import { modalEliminarPago } from "../Modales/modalEliminarPago";
import { API_CONFIG } from "../../../../config/api";

const moneda = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const API_URL = `${API_CONFIG.BASE_URL}/pagos`;

const estadoInicial = {
  paginaActual: 1,
  registrosPorPagina: 10,
  terminoBusqueda: "",
  filtroEstado: "todos",
  filtroVisibilidad: "activos",
  cargando: true,
};

const reductor = (estado, accion) => {
  switch (accion.tipo) {
    case "ESTABLECER_PAGINA":
      return { ...estado, paginaActual: accion.valor };
    case "ESTABLECER_REGISTROS_POR_PAGINA":
      return { ...estado, registrosPorPagina: accion.valor, paginaActual: 1 };
    case "ESTABLECER_BUSQUEDA":
      return { ...estado, terminoBusqueda: accion.valor, paginaActual: 1 };
    case "ESTABLECER_FILTRO_ESTADO":
      return { ...estado, filtroEstado: accion.valor, paginaActual: 1 };
    case "ESTABLECER_FILTRO_VISIBILIDAD":
      return { ...estado, filtroVisibilidad: accion.valor, paginaActual: 1 };
    case "ESTABLECER_CARGANDO":
      return { ...estado, cargando: accion.valor };
    default:
      return estado;
  }
};

const GestionPagos = ({ vistaActual, onCambiarVista }) => {
  const [estado, despachar] = useReducer(reductor, estadoInicial);
  const {
    paginaActual,
    registrosPorPagina,
    terminoBusqueda,
    filtroEstado,
    filtroVisibilidad,
    cargando,
  } = estado;

  const [rolUsuario] = useState(
    localStorage.getItem("rol") || "Vendedor"
  );

  const [permisos] = useState(() => {
    const guardados = localStorage.getItem("permisos") || "";
    try {
      const valores = JSON.parse(guardados);
      return Array.isArray(valores) ? valores : [];
    } catch {
      return guardados.split(",").filter(Boolean);
    }
  });
  const puedeEditar = rolUsuario === "admin" || permisos.includes("ventas.pagos.editar");
  const [modalNuevoAbierto, setModalNuevoAbierto] = useState(false);
  const [modalAgregarAbonoAbierto, setModalAgregarAbonoAbierto] = useState(false);
  const [modalReciboAbierto, setModalReciboAbierto] = useState(false);
  const [modalFacturaAbierto, setModalFacturaAbierto] = useState(false);

  const [modalAbierto, establecerModalAbierto] = useState(false);
  const [modalEditarAbierto, establecerModalEditarAbierto] = useState(false);
  const [modalReactivarAbierto, establecerModalReactivarAbierto] =
    useState(false);
  const [
    modalEliminarDefinitivoAbierto,
    establecerModalEliminarDefinitivoAbierto,
  ] = useState(false);
  const [pagoSeleccionado, establecerPagoSeleccionado] = useState(null);
  const [datosPagos, establecerDatosPagos] = useState([]);

  const cargarPagos = useCallback(async () => {
    try {
      despachar({ tipo: "ESTABLECER_CARGANDO", valor: true });
      const token = localStorage.getItem("token");
      const res = await axios.get(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      const pagos = res.data.data || [];
      establecerDatosPagos(pagos);
      establecerPagoSeleccionado((actual) => actual ? pagos.find((pago) => pago.id === actual.id) || null : null);
    } catch (error) {
      console.error("Error al cargar pagos:", error);
      await mostrarAviso("No se pudieron actualizar los planes de pago. Intenta nuevamente.");
    } finally {
      despachar({ tipo: "ESTABLECER_CARGANDO", valor: false });
    }
  }, []);

  useEffect(() => {
    cargarPagos();
  }, [cargarPagos]);

  const estadisticas = useMemo(() => {
    const pagosVisibles = rolUsuario === "admin"
      ? datosPagos.filter((p) => {
        if (filtroVisibilidad === "activos") return p.activo;
        if (filtroVisibilidad === "eliminados") return !p.activo;
        return true;
      })
      : datosPagos.filter((p) => p.activo); // vendedor: solo activos

    return {
      total: pagosVisibles.length,
      pagados: pagosVisibles.filter((p) => p.estado === "PAGADO").length,
      vencidos: pagosVisibles.filter((p) => p.estado === "VENCIDO").length,
    };
  }, [datosPagos, rolUsuario, filtroVisibilidad]);

  const datosFiltrados = useMemo(() => {
    return datosPagos.filter((pago) => {
      // ── Filtro de visibilidad ────────────────────────────────
      if (rolUsuario === "admin") {
        // Admin: respeta el selector de vista
        if (filtroVisibilidad === "activos" && !pago.activo) return false;
        if (filtroVisibilidad === "eliminados" && pago.activo) return false;
        // "todos" → no filtra
      } else {
        // Vendedor/otros: solo ven activos, sin importar el selector
        if (!pago.activo) return false;
      }

      const cumpleBusqueda =
        (pago.cliente?.nombre || "").toLowerCase().includes(terminoBusqueda.toLowerCase()) ||
        pago.id.toString().includes(terminoBusqueda) ||
        (pago.numeroContrato || "").toLowerCase().includes(terminoBusqueda.toLowerCase()) ||
        (pago.servicio?.tipo || "").toLowerCase().includes(terminoBusqueda.toLowerCase()) ||
        (pago.servicio?.descripcion || "").toLowerCase().includes(terminoBusqueda.toLowerCase());

      const cumpleFiltroEstado =
        filtroEstado === "todos" ||
        (pago.estado || "").toLowerCase() === filtroEstado.toLowerCase();

      return cumpleBusqueda && cumpleFiltroEstado;
    });
  }, [
    terminoBusqueda, filtroEstado, filtroVisibilidad, datosPagos, rolUsuario]);

  const totalRegistros = datosFiltrados.length;
  const totalPaginas = Math.ceil(totalRegistros / registrosPorPagina);
  const indiceInicio = (paginaActual - 1) * registrosPorPagina;
  const indiceFinal = indiceInicio + registrosPorPagina;
  const datosPaginados = useMemo(() => datosFiltrados.slice(indiceInicio, indiceFinal), [datosFiltrados, indiceInicio, indiceFinal]);

  const cambiarPagina = (nuevaPagina) => {
    if (nuevaPagina >= 1 && nuevaPagina <= totalPaginas) {
      despachar({ tipo: "ESTABLECER_PAGINA", valor: nuevaPagina });
    }
  };

  const manejarCambioRegistros = (evento) => {
    despachar({
      tipo: "ESTABLECER_REGISTROS_POR_PAGINA",
      valor: parseInt(evento.target.value),
    });
  };

  const manejarBusqueda = (evento) => {
    despachar({ tipo: "ESTABLECER_BUSQUEDA", valor: evento.target.value });
  };

  const manejarFiltroVisibilidad = (evento) => {
    despachar({
      tipo: "ESTABLECER_FILTRO_VISIBILIDAD",
      valor: evento.target.value,
    });
  };

  const manejarAccion = (accion, pago) => {
    try {
      switch (accion) {
        case "ver":
          establecerPagoSeleccionado(pago);
          establecerModalAbierto(true);
          break;
        case "agregarAbono":
          establecerPagoSeleccionado(pago);
          setModalAgregarAbonoAbierto(true);
          break;
        case "recibo":
          establecerPagoSeleccionado(pago);
          setModalReciboAbierto(true);
          break;
        case "factura":
          establecerPagoSeleccionado(pago);
          setModalFacturaAbierto(true);
          break;
        case "editar":
          establecerPagoSeleccionado(pago);
          establecerModalEditarAbierto(true);
          break;
        case "eliminar":
          modalEliminarPago(pago, async () => {
            establecerDatosPagos((prevPagos) =>
              prevPagos.map((p) =>
                p.id === pago.id ? { ...p, activo: false } : p
              )
            );
          });
          break;
        case "regenerar":
          establecerPagoSeleccionado(pago);
          establecerModalReactivarAbierto(true);
          break;
        case "eliminarDefinitivo":
          establecerPagoSeleccionado(pago);
          establecerModalEliminarDefinitivoAbierto(true);
          break;
        case "crearTodos":
          establecerPagoSeleccionado(pago);
          window.location.assign("/servicios-clientes");
          break;
        default:
          console.warn("Acción no reconocida:", accion);
      }
    } catch (error) {
      console.error("Error al procesar la acción:", error);
      mostrarAviso(
        "Ocurrió un error al procesar la acción. Por favor, intente nuevamente."
      );
    }
  };

  const manejarReactivarPago = async (pago) => {
    establecerDatosPagos((prevPagos) =>
      prevPagos.map((p) => (p.id === pago.id ? { ...p, activo: true } : p))
    );
  };

  const manejarEliminarDefinitivo = async (pago) => {
    establecerDatosPagos((prevPagos) =>
      prevPagos.filter((p) => p.id !== pago.id)
    );
  };

  const obtenerClaseEstado = (estado) => {
    switch (estado.toLowerCase()) {
      case "pagado":
        return "pagos-estado-pagado";
      case "vencido":
        return "pagos-estado-vencido";
      default:
        return "pagos-estado-vencido";
    }
  };

  const generarNumerosPaginacion = () => {
    const numeros = [];
    const maximoVisibles = 5;

    if (totalPaginas <= maximoVisibles) {
      for (let i = 1; i <= totalPaginas; i++) {
        numeros.push(i);
      }
    } else {
      if (paginaActual <= 3) {
        for (let i = 1; i <= 4; i++) {
          numeros.push(i);
        }
        numeros.push("...");
        numeros.push(totalPaginas);
      } else if (paginaActual >= totalPaginas - 2) {
        numeros.push(1);
        numeros.push("...");
        for (let i = totalPaginas - 3; i <= totalPaginas; i++) {
          numeros.push(i);
        }
      } else {
        numeros.push(1);
        numeros.push("...");
        numeros.push(paginaActual - 1);
        numeros.push(paginaActual);
        numeros.push(paginaActual + 1);
        numeros.push("...");
        numeros.push(totalPaginas);
      }
    }

    return numeros;
  };

  const puedeCrearOrden = (pago) => {
    const porcentajePagado =
      (pago.planPago?.montoPagado / pago.planPago?.montoTotal) * 100;
    return porcentajePagado >= 50;
  };

  return (
    <>
      <div className="pagos-contenedor-principal tabla-gestion">
        <div className="pagos-encabezado">
          <div className="pagos-seccion-logo">
            <div className="pagos-icono-principal">
              <CreditCard size={24} />
            </div>
            <div>
              <h1 className="pagos-titulo">Planes de pago</h1>
              <p className="pagos-subtitulo">
                Saldos, abonos y comprobantes de cada plan
              </p>
            </div>
          </div>

          <div className="pagos-estadisticas-header">
            <div className="pagos-tarjeta-estadistica total">
              <BarChart3 className="pagos-icono-estadistica" size={20} />
              <span className="pagos-valor-estadistica">
                {estadisticas.total}
              </span>
              <span className="pagos-etiqueta-estadistica">Total</span>
            </div>
            <div className="pagos-tarjeta-estadistica pagados">
              <CheckCircle className="pagos-icono-estadistica" size={20} />
              <span className="pagos-valor-estadistica">
                {estadisticas.pagados}
              </span>
              <span className="pagos-etiqueta-estadistica">Pagados</span>
            </div>
            <div className="pagos-tarjeta-estadistica vencidos">
              <AlertCircle className="pagos-icono-estadistica" size={20} />
              <span className="pagos-valor-estadistica">
                {estadisticas.vencidos}
              </span>
              <span className="pagos-etiqueta-estadistica">Vencidos</span>
            </div>
          </div>
        </div>

        <div className="pagos-controles">
          <div className="pagos-seccion-izquierda">
            <div className="pagos-control-registros">
              <label htmlFor="registros">Mostrar</label>
              <Select
                id="registros"
                value={registrosPorPagina}
                onChange={manejarCambioRegistros}
                className="pagos-selector-registros"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </Select>
              <span>registros</span>
            </div>

            <div className="pagos-filtro-estado">
              <Filter size={16} />
              <label htmlFor="filtro-vista">Vista:</label>
              <Select
                id="filtro-vista"
                value={vistaActual}
                onChange={onCambiarVista}
                className="pagos-selector-filtro"
              >
                <option value="pagos">Planes de pago</option>
                <option value="facturas">Gestión de Facturas</option>
              </Select>
            </div>

            {rolUsuario === "admin" && (
              <div className="pagos-filtro-estado">
                <Eye size={16} />
                <label htmlFor="filtro-visibilidad">Estado:</label>
                <Select
                  id="filtro-visibilidad"
                  value={filtroVisibilidad}
                  onChange={manejarFiltroVisibilidad}
                  className="pagos-selector-filtro"
                >
                  <option value="activos">Activos</option>
                  <option value="eliminados">Eliminados</option>
                  <option value="todos">Todos</option>
                </Select>
              </div>
            )}
          </div>

          <div className="pagos-seccion-derecha">
            {puedeEditar && <button type="button" className="pagos-boton-nuevo-plan" onClick={() => setModalNuevoAbierto(true)}><Plus size={18} />Nuevo plan de pago</button>}
            <div className="pagos-control-busqueda">
              <input
                type="text"
                placeholder="Buscar cliente, ..."
                aria-label="Buscar planes de pago"
                value={terminoBusqueda}
                onChange={manejarBusqueda}
                className="pagos-entrada-buscar"
              />
              <Search className="pagos-icono-buscar" size={18} aria-hidden="true" focusable="false" />
            </div>
          </div>
        </div>

        <div className="pagos-contenedor-tabla">
          {cargando ? (
            <div className="pagos-estado-cargando">
              <p>
                Cargando pagos{" "}
                <svg
                  width="30"
                  height="30"
                  fill="hsla(227, 11%, 84%, 1.00)"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle cx="4" cy="12" r="3">
                    <animate
                      id="spinner_qFRN"
                      begin="0;spinner_OcgL.end+0.25s"
                      attributeName="cy"
                      calcMode="spline"
                      dur="0.6s"
                      values="12;6;12"
                      keySplines=".33,.66,.66,1;.33,0,.66,.33"
                    />
                  </circle>
                  <circle cx="12" cy="12" r="3">
                    <animate
                      begin="spinner_qFRN.begin+0.1s"
                      attributeName="cy"
                      calcMode="spline"
                      dur="0.6s"
                      values="12;6;12"
                      keySplines=".33,.66,.66,1;.33,0,.66,.33"
                    />
                  </circle>
                  <circle cx="20" cy="12" r="3">
                    <animate
                      id="spinner_OcgL"
                      begin="spinner_qFRN.begin+0.2s"
                      attributeName="cy"
                      calcMode="spline"
                      dur="0.6s"
                      values="12;6;12"
                      keySplines=".33,.66,.66,1;.33,0,.66,.33"
                    />
                  </circle>
                </svg>
              </p>
            </div>
          ) : datosPaginados.length === 0 ? (
            <div className="pagos-estado-vacio">
              <div className="pagos-icono-vacio">
                <FileText size={64} />
              </div>
              <h3 className="pagos-mensaje-vacio">No se encontraron pagos</h3>
              <p className="pagos-submensaje-vacio">
                {terminoBusqueda || filtroEstado !== "todos"
                  ? "Intenta ajustar los filtros de búsqueda"
                  : "No hay pagos registrados en el sistema"}
              </p>
            </div>
          ) : (
            <DataTable className="pagos-tabla" minWidth={1180}>
              <thead>
                <tr className="pagos-fila-encabezado">
                  <th>ID</th>
                  <th>Cliente</th>
                  <th>Total</th>
                  <th>Pagado / saldo</th>
                  <th>Abonos</th>
                  <th>Vencimiento</th>
                  <th>Estado</th>
                  {rolUsuario === "admin" && <th>Visible</th>}
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {datosPaginados.map((pago, indice) => (
                  <tr
                    key={pago.id}
                    className={`pagos-fila-pago ${!pago.activo ? "pagos-fila-eliminada" : ""
                      }`}
                    style={{ animationDelay: `${indice * 0.05}s` }}
                  >
                    <td className="pagos-columna-id">
                      #{pago.id.toString().padStart(3, "0")}
                    </td>
                    <td className="pagos-columna-cliente">
                      {pago.cliente?.nombre}
                      <small className="pagos-contrato-plan">{pago.numeroContrato}</small>
                    </td>
                    <td className="pagos-columna-monto">
                      {moneda.format(Number(pago.planPago?.montoTotal || 0))}
                    </td>
                    <td className="pagos-resumen-saldo">
                      <span>Pagado {moneda.format(Number(pago.planPago?.montoPagado || 0))}</span>
                      <strong>Saldo {moneda.format(Number(pago.planPago?.saldoPendiente || 0))}</strong>
                    </td>
                    <td>
                      <div className="pagos-progreso-plan">
                        <progress
                          aria-label={`Progreso del plan ${pago.numeroContrato || pago.id}`}
                          max={Number(pago.planPago?.montoTotal) || 1}
                          value={Math.max(0, Number(pago.planPago?.montoPagado) || 0)}
                        />
                        <span className="pagos-conteo-abonos">
                          {(pago.historialAbonos || []).filter((abono) => abono.activo !== false).length} de {pago.planPago?.abonosPlaneados || 0} abonos
                        </span>
                      </div>
                    </td>
                    <td>{pago.fechaFinalizacion || pago.proximoVencimiento || "Sin fecha"}</td>
                    <td>
                      <span
                        className={`pagos-badge-estado ${obtenerClaseEstado(
                          pago.estado
                        )}`}
                      >
                        <span className="pagos-indicador-estado"></span>
                        {pago.estado}
                      </span>
                    </td>
                    {rolUsuario === "admin" && (
                      <td>
                        <span
                          className={`pagos-badge-visibilidad ${pago.activo ? "pagos-visible" : "pagos-no-visible"
                            }`}
                        >
                          {pago.activo ? "✓ Sí" : "✗ No"}
                        </span>
                      </td>
                    )}
                    <td className="pagos-columna-acciones">
                      <div className="pagos-botones-accion">
                        <button
                          className="pagos-boton-accion pagos-ver"
                          onClick={() => manejarAccion("ver", pago)}
                          title="Ver detalle"
                          aria-label={`Ver detalle del plan ${pago.numeroContrato || pago.id}`}
                          disabled={cargando}
                        >
                          <Eye size={14} />
                        </button>

                        {puedeEditar && pago.activo && <>
                          <button
                            type="button"
                            className="pagos-boton-accion pagos-editar"
                            onClick={() => manejarAccion("editar", pago)}
                            title="Editar plan de pago"
                            disabled={cargando}
                          ><Edit size={16} /></button>
                          <button
                            type="button"
                            className="pagos-boton-accion pagos-registrar-abono"
                            onClick={() => manejarAccion("agregarAbono", pago)}
                            title="Registrar abono"
                            aria-label={`Registrar abono en el plan ${pago.numeroContrato || pago.id}`}
                            disabled={cargando || Number(pago.planPago?.saldoPendiente || 0) <= 0}
                          ><Coins size={16} /></button>
                        </>}
                        {pago.activo && <>
                          <button type="button" className="pagos-boton-accion pagos-ver" title="Generar recibo de abono" disabled={cargando} onClick={() => manejarAccion("recibo", pago)}><Receipt size={16} /></button>
                          <button type="button" className="pagos-boton-accion pagos-ver" title="Facturar abonos" disabled={cargando} onClick={() => manejarAccion("factura", pago)}><FileText size={16} /></button>
                        </>}

                        {(permisos.includes("ventas.pagos.eliminar") && pago.activo) && (
                          <button
                            className="pagos-boton-accion pagos-eliminar"
                            onClick={() => manejarAccion("eliminar", pago)}
                            title="Eliminar de mi vista"
                            disabled={cargando}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}

                        {rolUsuario === "admin" && (
                          <>
                            {!pago.activo && (
                              <button
                                className="pagos-boton-accion pagos-reactivar"
                                onClick={() => manejarAccion("regenerar", pago)}
                                title="Reactivar pago"
                                disabled={cargando}
                              >
                                <RotateCcw size={14} />
                              </button>
                            )}
                            <button
                              className="pagos-boton-accion pagos-eliminar"
                              onClick={() =>
                                manejarAccion("eliminarDefinitivo", pago)
                              }
                              title={
                                pago.activo
                                  ? "Eliminar definitivamente"
                                  : "Eliminar de raíz"
                              }
                              disabled={cargando}
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                        {pago.activo && (
                          <button
                            className={`pagos-boton-accion pagos-crear-todos ${!puedeCrearOrden(pago)
                              ? "pagos-crear-todos-deshabilitado"
                              : ""
                              }`}
                            onClick={() => manejarAccion("crearTodos", pago)}
                            title={
                              puedeCrearOrden(pago)
                                ? "Generar órdenes desde Servicios"
                                : "Generar órdenes desde Servicios"
                            }
                            disabled={cargando}
                          >
                            <Plus size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
        </div>

        {datosPaginados.length > 0 && !cargando && (
          <div className="pagos-pie-tabla">
            <div className="pagos-informacion-registros">
              Mostrando <strong>{indiceInicio + 1}</strong> a{" "}
              <strong>{Math.min(indiceFinal, totalRegistros)}</strong> de{" "}
              <strong>{totalRegistros}</strong> registros
              {(terminoBusqueda || filtroEstado !== "todos") && (
                <span className="pagos-info-filtro">
                  (filtrado de {datosPagos.length} registros totales)
                </span>
              )}
            </div>

            <div className="pagos-controles-paginacion">
              <button
                className="pagos-boton-paginacion"
                onClick={() => cambiarPagina(paginaActual - 1)}
                disabled={paginaActual === 1 || cargando}
              >
                <ChevronLeft size={16} />
                Anterior
              </button>

              <div className="pagos-numeros-paginacion">
                {generarNumerosPaginacion().map((numero, indice) =>
                  numero === "..." ? (
                    <span key={`ellipsis-${indice}`} className="pagos-ellipsis">
                      ...
                    </span>
                  ) : (
                    <button
                      key={numero}
                      className={`pagos-numero-pagina ${paginaActual === numero ? "pagos-activo" : ""
                        }`}
                      onClick={() => cambiarPagina(numero)}
                      disabled={cargando}
                    >
                      {numero}
                    </button>
                  )
                )}
              </div>

              <button
                className="pagos-boton-paginacion"
                onClick={() => cambiarPagina(paginaActual + 1)}
                disabled={paginaActual === totalPaginas || cargando}
              >
                Siguiente
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      <ModalVerAbono
        abierto={modalAbierto}
        onCerrar={() => establecerModalAbierto(false)}
        pagoSeleccionado={pagoSeleccionado}
        onActualizar={cargarPagos}
        puedeEliminar={rolUsuario === "admin" || permisos.includes("ventas.pagos.eliminar")}
        puedeEditar={puedeEditar}
      />

      <ModalEditarAbono
        abierto={modalEditarAbierto}
        onCerrar={() => establecerModalEditarAbierto(false)}
        pagoSeleccionado={pagoSeleccionado}
        onGuardar={cargarPagos}
      />
      <ModalNuevoPago abierto={modalNuevoAbierto} onCerrar={() => setModalNuevoAbierto(false)} onGuardar={cargarPagos} />
      <ModalAgregarAbono abierto={modalAgregarAbonoAbierto} onCerrar={() => setModalAgregarAbonoAbierto(false)} pagoSeleccionado={pagoSeleccionado} onGuardar={cargarPagos} />
      <ModalReciboAbono abierto={modalReciboAbierto} onCerrar={() => setModalReciboAbierto(false)} pagoSeleccionado={pagoSeleccionado} />
      <ModalFacturaAbono abierto={modalFacturaAbierto} onCerrar={() => setModalFacturaAbierto(false)} pagoSeleccionado={pagoSeleccionado} onFacturar={cargarPagos} />

      <ModalReactivarPago
        estaAbierto={modalReactivarAbierto}
        alCerrar={() => establecerModalReactivarAbierto(false)}
        pago={pagoSeleccionado}
        alReactivar={manejarReactivarPago}
      />

      <ModalEliminarDefinitivo
        estaAbierto={modalEliminarDefinitivoAbierto}
        alCerrar={() => establecerModalEliminarDefinitivoAbierto(false)}
        pago={pagoSeleccionado}
        alEliminar={manejarEliminarDefinitivo}
      />

    </>
  );
};

export default GestionPagos;
