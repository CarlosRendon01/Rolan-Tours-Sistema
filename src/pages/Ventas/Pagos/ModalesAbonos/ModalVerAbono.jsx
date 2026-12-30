import ModalShell from "../../../../components/ui/ModalShell.jsx";
import { lazyDialog } from "../../../../components/ui/lazyDialog.jsx";
import { useState, useEffect } from 'react';
import {
  X,
  User,
  Mail,
  Phone,
  Calendar,
  MapPin,
  FileText,
  DollarSign,
  CreditCard,
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Receipt,
  Info,
  Trash2,
  XCircle,
  RotateCcw,
  Edit,
} from "lucide-react";
import "./ModalVerAbono.css";
import { modalEliminarPago as modalEliminarAbono } from "../ModalesAbonos/ModalEliminarAbono";
const ModalReactivarAbono = lazyDialog(() => import("../ModalesAbonos/ModalReactivarAbono"));
const ModalEliminarDefinitivoAbono = lazyDialog(() => import("../ModalesAbonos/ModalEliminarDefinitivoAbono"));
const ModalFormularioAbono = lazyDialog(() => import("./ModalAgregarAbono"));
import { API_CONFIG } from "../../../../config/api";

const ModalVerAbono = ({
  abierto,
  onCerrar,
  pagoSeleccionado,
  onActualizar,
  puedeEliminar = false,
  puedeEditar = false,
}) => {
  const [tabActiva, setTabActiva] = useState(1);
  const [abonoEditando, setAbonoEditando] = useState(null);
  const [modalReactivarAbierto, setModalReactivarAbierto] = useState(false);
  const [modalEliminarDefinitivoAbierto, setModalEliminarDefinitivoAbierto] = useState(false);
  const [abonoSeleccionado, setAbonoSeleccionado] = useState(null);
  const [datosActualizados, setDatosActualizados] = useState(pagoSeleccionado);

  const rolUsuario = localStorage.getItem("rol") || "vendedor";

  useEffect(() => {
    if (pagoSeleccionado) {
      setDatosActualizados(pagoSeleccionado);
    }
  }, [pagoSeleccionado]);

  if (!abierto || !datosActualizados) return null;

  const calcularProgreso = (montoPagado, montoTotal) => {
    const total = Number(montoTotal);
    return total > 0 ? Math.min(100, Math.max(0, Math.round((Number(montoPagado) / total) * 100))) : 0;
  };

  const obtenerEstadoClase = (estado) => {
    switch (estado) {
      case "PAGADO":
        return "estado-finalizado";
      case "EN_PROCESO":
        return "estado-en-proceso";
      case "VENCIDO":
        return "estado-vencido";
      default:
        return "estado-en-proceso";
    }
  };

  const progreso = calcularProgreso(
    datosActualizados.planPago.montoPagado,
    datosActualizados.planPago.montoTotal
  );

  const abonosFiltrados =
    datosActualizados.historialAbonos?.filter((abono) => {
      if (rolUsuario !== "admin") {
        return abono.activo !== false;
      }
      return true;
    }) || [];

  const cantidadAbonos = abonosFiltrados.length;

  const eliminarAbonoSoft = async (abono) => {
    const abonoConFormato = {
      id: abono.id,
      cliente: { nombre: datosActualizados.cliente.nombre },
      planPago: {
        montoTotal: abono.monto,
        abonosRealizados: 0,
      },
    };

    await modalEliminarAbono(abonoConFormato, async () => {
      if (onActualizar) {
        await onActualizar();
      }
    });
  };

  const abrirModalReactivar = (abono) => {
    setAbonoSeleccionado({
      id: abono.id,
      cliente: datosActualizados.cliente,
      servicio: datosActualizados.servicio,
      planPago: {
        ...datosActualizados.planPago,
        montoTotal: abono.monto,
      },
    });
    setModalReactivarAbierto(true);
  };

  const abrirModalEliminarDefinitivo = (abono) => {
    setAbonoSeleccionado({
      id: abono.id,
      cliente: datosActualizados.cliente,
      servicio: datosActualizados.servicio,
      planPago: {
        ...datosActualizados.planPago,
        montoTotal: abono.monto,
      },
    });
    setModalEliminarDefinitivoAbierto(true);
  };

  const manejarReactivar = async () => {
    if (onActualizar) {
      await onActualizar();
    }
    setModalReactivarAbierto(false);
  };

  const manejarEliminarDefinitivo = async () => {
    if (onActualizar) {
      await onActualizar();
    }
    setModalEliminarDefinitivoAbierto(false);
  };

  const descargarArchivo = async (abonoId, nombre) => {
    try {
      const token = localStorage.getItem("token");
      const url = `${API_CONFIG.BASE_URL}/abonos/${abonoId}/comprobante`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Error al descargar');

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = nombre;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Error al descargar:", error);
    }
  };

  return (
    <>
      <ModalShell owner="ventas-pagos-modalesabonos-modalverabono" className="modal-ver-abono-overlay" onClick={onCerrar}>
        <div
          className="modal-ver-abono-contenedor"
          onClick={(e) => e.stopPropagation()}
        >
          {/* HEADER */}
          <div className="modal-ver-abono-header">
            <div className="modal-ver-abono-header-contenido">
              <FileText size={28} />
              <div>
                <h2 className="modal-ver-abono-titulo">Detalle del plan de pago</h2>
                <p className="modal-ver-abono-subtitulo">
                  Contrato: {datosActualizados.numeroContrato}
                </p>
              </div>
            </div>
            <button className="modal-ver-abono-boton-cerrar" onClick={onCerrar}>
              <X size={24} />
            </button>
          </div>

          {/* TABS */}
          <div className="modal-ver-abono-tabs">
            <button
              className={`modal-ver-abono-tab ${tabActiva === 1 ? "activa" : ""}`}
              onClick={() => setTabActiva(1)}
              type="button"
            >
              <Info size={18} />
              Información General
            </button>
            <button
              className={`modal-ver-abono-tab ${tabActiva === 2 ? "activa" : ""}`}
              onClick={() => setTabActiva(2)}
              type="button"
            >
              <Receipt size={18} />
              Historial
              <span className="modal-ver-abono-tab-badge">{cantidadAbonos}</span>
            </button>
          </div>

          {/* CONTENIDO */}
          <div className="modal-ver-abono-contenido">

            {/* TAB 1 - Información General */}
            {tabActiva === 1 && (
              <div className="modal-ver-abono-tab-contenido">
                <div className="modal-ver-abono-seccion-estado">
                  <div
                    className={`modal-ver-abono-badge-estado ${obtenerEstadoClase(datosActualizados.estado)}`}
                  >
                    {datosActualizados.estado === "PAGADO" ? (
                      <CheckCircle size={16} />
                    ) : (
                      <Clock size={16} />
                    )}
                    <span>
                      {datosActualizados.estado === "PAGADO" ? "Pago Completado" : "En Proceso"}
                    </span>
                  </div>
                  <div className="modal-ver-abono-fecha-creacion">
                    <Calendar size={14} />
                    Registrado el {datosActualizados.fechaCreacion}
                  </div>
                </div>

                {/* Cliente */}
                <div className="modal-ver-abono-seccion">
                  <h3 className="modal-ver-abono-titulo-seccion">
                    <User size={18} />
                    Cliente
                  </h3>
                  <div className="modal-ver-abono-grid">
                    <div className="modal-ver-abono-campo">
                      <label><User size={14} /> Nombre</label>
                      <div className="modal-ver-abono-valor">{datosActualizados.cliente.nombre}</div>
                    </div>
                    <div className="modal-ver-abono-campo">
                      <label><Mail size={14} /> Email</label>
                      <div className="modal-ver-abono-valor">{datosActualizados.cliente.email}</div>
                    </div>
                    {datosActualizados.cliente.telefono && (
                      <div className="modal-ver-abono-campo">
                        <label><Phone size={14} /> Teléfono</label>
                        <div className="modal-ver-abono-valor">{datosActualizados.cliente.telefono}</div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Servicio */}
                <div className="modal-ver-abono-seccion">
                  <h3 className="modal-ver-abono-titulo-seccion">
                    <MapPin size={18} />
                    Servicio
                  </h3>
                  <div className="modal-ver-abono-grid">
                    <div className="modal-ver-abono-campo">
                      <label><FileText size={14} /> Tipo de Tour</label>
                      <div className="modal-ver-abono-valor-destacado">{datosActualizados.servicio.tipo}</div>
                    </div>
                    <div className="modal-ver-abono-campo">
                      <label><FileText size={14} /> Descripción</label>
                      <div className="modal-ver-abono-valor">{datosActualizados.servicio.descripcion}</div>
                    </div>
                    <div className="modal-ver-abono-campo">
                      <label><Calendar size={14} /> Fecha del Tour</label>
                      <div className="modal-ver-abono-valor">{datosActualizados.servicio.fechaTour}</div>
                    </div>
                  </div>
                </div>

                {/* Plan de Pago */}
                <div className="modal-ver-abono-seccion">
                  <h3 className="modal-ver-abono-titulo-seccion">
                    <DollarSign size={18} />
                    Plan de Pago
                  </h3>

                  <div className="modal-ver-abono-progreso-contenedor">
                    <div className="modal-ver-abono-progreso-info">
                      <span className="modal-ver-abono-progreso-texto">Progreso del Pago</span>
                      <span className="modal-ver-abono-progreso-porcentaje">{progreso}%</span>
                    </div>
                    <div className="modal-ver-abono-barra-progreso">
                      <div
                        className="modal-ver-abono-barra-progreso-relleno"
                        style={{
                          width: `${progreso}%`,
                          background:
                            progreso === 100
                              ? "linear-gradient(90deg, #10b981 0%, #059669 100%)"
                              : "linear-gradient(90deg, #2563eb 0%, #3b82f6 100%)",
                        }}
                      />
                    </div>
                  </div>

                  <div className="modal-ver-abono-estadisticas-grid">
                    <div className="modal-ver-abono-tarjeta-stat destacado">
                      <div className="modal-ver-abono-stat-contenido">
                        <span className="modal-ver-abono-stat-label">
                          <DollarSign size={16} /> Total
                        </span>
                        <span className="modal-ver-abono-stat-valor">
                          ${datosActualizados.planPago.montoTotal.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <div className="modal-ver-abono-tarjeta-stat">
                      <div className="modal-ver-abono-stat-contenido">
                        <span className="modal-ver-abono-stat-label">
                          <CheckCircle size={16} /> Pagado
                        </span>
                        <span className="modal-ver-abono-stat-valor">
                          ${datosActualizados.planPago.montoPagado.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <div className="modal-ver-abono-tarjeta-stat">
                      <div className="modal-ver-abono-stat-contenido">
                        <span className="modal-ver-abono-stat-label">
                          <AlertCircle size={16} /> Pendiente
                        </span>
                        <span className="modal-ver-abono-stat-valor">
                          ${datosActualizados.planPago.saldoPendiente.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <div className="modal-ver-abono-tarjeta-stat">
                      <div className="modal-ver-abono-stat-contenido">
                        <span className="modal-ver-abono-stat-label">
                          <TrendingUp size={16} /> Abonos
                        </span>
                        <span className="modal-ver-abono-stat-valor">
                          {(datosActualizados.historialAbonos || []).filter((abono) => abono.activo !== false).length} / {datosActualizados.planPago.abonosPlaneados}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="modal-ver-abono-info-adicional">
                    <div className="modal-ver-abono-info-item">
                      <span className="modal-ver-abono-info-label">Abono Mínimo:</span>
                      <span className="modal-ver-abono-info-valor">
                        ${datosActualizados.planPago.abonoMinimo.toLocaleString()}
                      </span>
                    </div>
                    {datosActualizados.estado !== "PAGADO" && (
                      <div className="modal-ver-abono-info-item">
                        <span className="modal-ver-abono-info-label">Próximo Vencimiento:</span>
                        <span className="modal-ver-abono-info-valor destacado">
                          <Clock size={14} />
                          {datosActualizados.proximoVencimiento}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Observaciones */}
                {datosActualizados.observaciones && (
                  <div className="modal-ver-abono-seccion">
                    <h3 className="modal-ver-abono-titulo-seccion">
                      <FileText size={18} />
                      Observaciones
                    </h3>
                    <div className="modal-ver-abono-observaciones-contenido">
                      {datosActualizados.observaciones}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2 - Historial */}
            {tabActiva === 2 && (
              <div className="modal-ver-abono-tab-contenido">
                <div className="modal-ver-abono-seccion">
                  <h3 className="modal-ver-abono-titulo-seccion">
                    <Receipt size={18} />
                    Historial de Abonos ({cantidadAbonos})
                  </h3>

                  {cantidadAbonos === 0 ? (
                    <div className="modal-ver-abono-sin-abonos">
                      <AlertCircle size={48} />
                      <p>
                        No hay abonos {rolUsuario === "admin" ? "registrados" : "visibles"}
                      </p>
                    </div>
                  ) : (
                    <div className="modal-ver-abono-historial">
                      {abonosFiltrados.map((abono, indice) => {
                        const estaEliminado = abono.activo === false;

                        return (
                          <div
                            key={indice}
                            className={`modal-ver-abono-item-historial ${estaEliminado ? "eliminado" : ""}`}
                          >
                            {/* Header del abono */}
                            <div className="modal-ver-abono-historial-header">
                              <div className="modal-ver-abono-historial-numero">
                                #{abono.numeroAbono}
                                {estaEliminado && (
                                  <span
                                    style={{
                                      marginLeft: "0.5rem",
                                      padding: "0.25rem 0.75rem",
                                      background: "#dc2626",
                                      color: "white",
                                      borderRadius: "6px",
                                      fontSize: "0.75rem",
                                      fontWeight: "700",
                                    }}
                                  >
                                    ELIMINADO
                                  </span>
                                )}
                              </div>
                              <span className="modal-ver-abono-historial-monto">
                                ${abono.monto.toLocaleString()}
                              </span>
                              <span className="modal-ver-abono-historial-fecha">
                                <Calendar size={14} />
                                {abono.fecha}
                              </span>
                            </div>

                            {/* Contenido del abono */}
                            <div className="modal-ver-abono-historial-contenido">
                              <div className="modal-ver-abono-historial-info">
                                <span className="modal-ver-abono-historial-metodo">
                                  <CreditCard size={14} />
                                  {abono.metodoPago}
                                </span>
                                {abono.referencia && (
                                  <span className="modal-ver-abono-referencia">
                                    Ref: {abono.referencia}
                                  </span>
                                )}
                                {abono.facturaGenerada && (
                                  <span
                                    style={{
                                      padding: "0.375rem 0.75rem",
                                      background: "#d1fae5",
                                      color: "#065f46",
                                      borderRadius: "8px",
                                      fontSize: "0.75rem",
                                      fontWeight: "700",
                                    }}
                                  >
                                    ✓ Facturado
                                  </span>
                                )}
                              </div>

                              {abono.observaciones && (
                                <div className="modal-ver-abono-historial-observaciones">
                                  {abono.observaciones}
                                </div>
                              )}

                              {/* Comprobante */}
                              {abono.comprobante && (
                                <div
                                  style={{
                                    marginTop: "0.75rem",
                                    padding: "0.75rem",
                                    background: "#f0f9ff",
                                    borderRadius: "8px",
                                    border: "1px solid #bae6fd",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "0.75rem",
                                  }}
                                >
                                  <span style={{ fontSize: "1.25rem" }}>
                                    {abono.comprobante.tipo && abono.comprobante.tipo.includes("pdf") ? "PDF" : "IMG"}
                                  </span>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <p
                                      style={{
                                        margin: 0,
                                        fontSize: "0.82rem",
                                        fontWeight: 600,
                                        color: "#0369a1",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      {abono.comprobante.nombre}
                                    </p>
                                    <p style={{ margin: 0, fontSize: "0.75rem", color: "#6b7280" }}>
                                      Comprobante adjunto
                                    </p>
                                  </div>
                                  <div style={{ display: "flex", gap: "0.5rem", flexShrink: 0 }}>
                                    <a
                                      href={abono.comprobante.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{
                                        padding: "0.35rem 0.75rem",
                                        background: "#0ea5e9",
                                        color: "white",
                                        borderRadius: "6px",
                                        fontSize: "0.8rem",
                                        fontWeight: 600,
                                        textDecoration: "none",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "0.35rem",
                                      }}
                                    >
                                      Ver
                                    </a>
                                    <button
                                      onClick={() => descargarArchivo(abono.id, abono.comprobante.nombre)}
                                      style={{
                                        padding: "0.35rem 0.75rem",
                                        background: "#10b981",
                                        color: "white",
                                        borderRadius: "6px",
                                        fontSize: "0.8rem",
                                        fontWeight: 600,
                                        border: "none",
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "0.35rem",
                                      }}
                                    >
                                      Descargar
                                    </button>
                                  </div>
                                </div>
                              )}

                              {/* Botones de acción */}
                              <div className="modal-ver-abono-botones-accion">
                                {!estaEliminado ? (
                                  <>
                                    {puedeEditar && datosActualizados.activo && <button
                                      type="button"
                                      onClick={() => setAbonoEditando(abono)}
                                      className="modal-ver-abono-boton-accion modal-ver-abono-boton-editar"
                                      aria-label={`Editar abono ${abono.numeroAbono}`}
                                    ><Edit size={16} />Editar abono</button>}
                                    {puedeEliminar && <button
                                      onClick={() => eliminarAbonoSoft(abono)}
                                      className="modal-ver-abono-boton-accion modal-ver-abono-boton-eliminar"
                                    >
                                      <Trash2 size={16} />
                                      Eliminar
                                    </button>}
                                    {rolUsuario === "admin" && (
                                      <button
                                        onClick={() => abrirModalEliminarDefinitivo(abono)}
                                        className="modal-ver-abono-boton-accion modal-ver-abono-boton-eliminar-definitivo"
                                      >
                                        <XCircle size={16} />
                                        Eliminar Definitivo
                                      </button>
                                    )}
                                  </>
                                ) : (
                                  <>
                                    {rolUsuario === "admin" && (
                                      <>
                                        <button
                                          onClick={() => abrirModalReactivar(abono)}
                                          className="modal-ver-abono-boton-accion modal-ver-abono-boton-restaurar"
                                        >
                                          <RotateCcw size={16} />
                                          Restaurar
                                        </button>
                                        <button
                                          onClick={() => abrirModalEliminarDefinitivo(abono)}
                                          className="modal-ver-abono-boton-accion modal-ver-abono-boton-eliminar-definitivo"
                                        >
                                          <XCircle size={16} />
                                          Eliminar de Raíz
                                        </button>
                                      </>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* FOOTER */}
          <div className="modal-ver-abono-footer">
            <button className="modal-ver-abono-boton-secundario" onClick={onCerrar}>
              Cerrar
            </button>
          </div>
        </div>
      </ModalShell>

      <ModalFormularioAbono
        abierto={Boolean(abonoEditando)}
        onCerrar={() => setAbonoEditando(null)}
        pagoSeleccionado={datosActualizados}
        abonoEditar={abonoEditando}
        onGuardar={onActualizar}
      />
      <ModalReactivarAbono
        estaAbierto={modalReactivarAbierto}
        alCerrar={() => setModalReactivarAbierto(false)}
        abono={abonoSeleccionado}
        alReactivar={manejarReactivar}
      />

      <ModalEliminarDefinitivoAbono
        estaAbierto={modalEliminarDefinitivoAbierto}
        alCerrar={() => setModalEliminarDefinitivoAbierto(false)}
        abono={abonoSeleccionado}
        alEliminar={manejarEliminarDefinitivo}
      />
    </>
  );
};

export default ModalVerAbono;
