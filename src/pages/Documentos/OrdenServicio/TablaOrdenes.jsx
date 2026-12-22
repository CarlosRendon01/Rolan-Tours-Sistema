import { useMemo } from 'react';
import Select from "../../../components/ui/Select.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import { lazyDialog } from "../../../components/ui/lazyDialog.jsx";
import { mostrarAviso } from '../../../utils/dialogos.js';
import { displayCalendarDate, singleLinePdfText, wrapPdfText } from '../../../utils/documentFormatting';
import { useState, useEffect } from 'react';
import axios from "axios";
import {
  Search,
  Edit,
  Eye,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Users,
  BarChart3,
  RotateCcw,
  FileText,
} from "lucide-react";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
const ModalVerOrden = lazyDialog(() => import("./Modales/ModalVerOrden"));
const ModalEditarOrden = lazyDialog(() => import("./Modales/ModalEditarOrden"));
const ModalEliminarOrden = lazyDialog(() => import("./Modales/ModalEliminarOrden"));
const ModalRestaurarOrden = lazyDialog(() => import("./Modales/ModalRestaurarOrden"));
const ModalEliminarDefinitivo = lazyDialog(() => import("./Modales/ModalEliminarDefinitivo"));
const ModalVisualizarPDF = lazyDialog(() => import("./Modales/ModalVisualizarPDF"));
import "./TablaOrdenes.css";
import { API_CONFIG } from "../../../config/api";

const TablaOrdenes = () => {
  const [rolUsuario] = useState(
    localStorage.getItem("rol") || "vendedor"
  );
  const [vehiculosDisponibles, setVehiculosDisponibles] = useState([]);
  const [conductoresDisponibles, setConductoresDisponibles] = useState([]);
  const [paginaActual, setPaginaActual] = useState(1);
  const [registrosPorPagina, setRegistrosPorPagina] = useState(10);
  const [terminoBusqueda, setTerminoBusqueda] = useState("");
  const [modalVerAbierto, setModalVerAbierto] = useState(false);
  const [modalEditarAbierto, setModalEditarAbierto] = useState(false);
  const [ordenAEliminar, setOrdenAEliminar] = useState(null);
  const [ordenARestaurar, setOrdenARestaurar] = useState(null);
  const [ordenAEliminarDefinitivo, setOrdenAEliminarDefinitivo] =
    useState(null);
  const [ordenSeleccionado, setOrdenSeleccionado] = useState(null);
  const [modalPDFAbierto, setModalPDFAbierto] = useState(false);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [ordenPDFActual, setOrdenPDFActual] = useState(null);
  const [datosOrdenes, setDatosOrdenes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [permisos] = useState(localStorage.getItem("permisos") || "");

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const token = localStorage.getItem("token");
      const [ordenesRes, vehiculosRes, conductoresRes] = await Promise.all([
        axios.get(`${API_CONFIG.BASE_URL}/ordenes-servicio`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }),
        axios.get(
          `${API_CONFIG.BASE_URL}/ordenes-servicio/vehiculos/disponibles`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          }
        ),
        axios.get(
          `${API_CONFIG.BASE_URL}/ordenes-servicio/conductores/disponibles`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          }
        ),
      ]);

      setDatosOrdenes(ordenesRes.data);
      setVehiculosDisponibles(vehiculosRes.data);
      setConductoresDisponibles(conductoresRes.data);
    } catch (error) {
      console.error("❌ Error al cargar datos:", error);
    } finally {
      setCargando(false);
    }
  };

  const ordenesFiltrados = useMemo(() => datosOrdenes.filter((orden) => {
    if (rolUsuario === "admin" && !orden.activo) {
      return true;
    }
    const busqueda = terminoBusqueda.toLowerCase();
    return (
      orden.id.toString().includes(busqueda) ||
      orden.folio.toString().includes(busqueda) ||
      (orden.nombre_cliente &&
        orden.nombre_cliente.toLowerCase().includes(busqueda)) ||
      (orden.ciudad_origen &&
        orden.ciudad_origen.toLowerCase().includes(busqueda)) ||
      (orden.destino && orden.destino.toLowerCase().includes(busqueda)) ||
      (orden.nombre_conductor &&
        orden.nombre_conductor.toLowerCase().includes(busqueda)) ||
      (orden.fecha_inicio_servicio &&
        orden.fecha_inicio_servicio.includes(busqueda))
    );
  }), [datosOrdenes, rolUsuario, terminoBusqueda]);

  const totalRegistros = ordenesFiltrados.length;
  const totalPaginas = Math.ceil(totalRegistros / registrosPorPagina);
  const indiceInicio = (paginaActual - 1) * registrosPorPagina;
  const indiceFin = indiceInicio + registrosPorPagina;
  const ordenesPaginados = useMemo(() => ordenesFiltrados.slice(indiceInicio, indiceFin), [ordenesFiltrados, indiceInicio, indiceFin]);
  const ordenesActivos = datosOrdenes.filter((c) => c.activo).length;
  const ordenesInactivos = datosOrdenes.filter((c) => !c.activo).length;

  const cambiarPagina = (nuevaPagina) => {
    if (nuevaPagina >= 1 && nuevaPagina <= totalPaginas) {
      setPaginaActual(nuevaPagina);
    }
  };

  const manejarCambioRegistros = (evento) => {
    setRegistrosPorPagina(parseInt(evento.target.value));
    setPaginaActual(1);
  };

  const manejarBusqueda = (evento) => {
    setTerminoBusqueda(evento.target.value);
    setPaginaActual(1);
  };

  const manejarAccion = (accion, orden) => {
    switch (accion) {
      case "ver":
        setOrdenSeleccionado(orden);
        setModalVerAbierto(true);
        break;
      case "editar":
        setOrdenSeleccionado(orden);
        setModalEditarAbierto(true);
        break;
      case "pdf":
        visualizarPDF(orden);
        break;
      case "eliminar":
        if (rolUsuario === "admin" && !orden.activo) {
          setOrdenAEliminarDefinitivo(orden);
        } else {
          setOrdenAEliminar(orden);
        }
        break;
      case "restaurar":
        setOrdenARestaurar(orden);
        break;
      default:
        break;
    }
  };

  const cerrarModalVer = () => {
    setModalVerAbierto(false);
    setOrdenSeleccionado(null);
  };

  const cerrarModalEditar = () => {
    setModalEditarAbierto(false);
    setOrdenSeleccionado(null);
  };

  const cerrarModalPDF = () => {
    setModalPDFAbierto(false);
    if (pdfUrl) {
      window.URL.revokeObjectURL(pdfUrl);
    }
    setPdfUrl(null);
    setOrdenPDFActual(null);
  };

  const fixHora = (h) => {
    if (!h || typeof h !== "string") return null;
    if (h.includes("AM") || h.includes("PM")) {
      const [time, modifier] = h.split(" ");
      let [hours, minutes] = time.split(":");

      if (modifier === "PM" && hours !== "12") {
        hours = String(parseInt(hours, 10) + 12);
      }
      if (modifier === "AM" && hours === "12") {
        hours = "00";
      }

      return `${hours}:${minutes}`;
    }
    return h.length >= 4 ? h : null;
  };

  const manejarGuardarOrden = async (datosActualizados) => {
    try {
      const token = localStorage.getItem("token");
      const datosOrden = {
        folio: datosActualizados.folio,
        fecha_orden_servicio: datosActualizados.fecha_orden_servicio,
        nombre_prestador:
          datosActualizados.nombre_prestador || "Antonio Alonso Meza",

        operador_id: datosActualizados.operador_id || null,
        nombre_conductor: datosActualizados.nombre_conductor || null,
        apellido_paterno_conductor:
          datosActualizados.apellido_paterno_conductor || null,
        apellido_materno_conductor:
          datosActualizados.apellido_materno_conductor || null,
        telefono_conductor: datosActualizados.telefono_conductor || null,
        licencia_conductor: datosActualizados.licencia_conductor || null,
        nombre_cliente: datosActualizados.nombre_cliente,
        telefono_cliente: datosActualizados.telefono_cliente,
        ciudad_origen: datosActualizados.ciudad_origen,
        punto_intermedio: datosActualizados.punto_intermedio,
        destino: datosActualizados.destino,
        numero_pasajeros: datosActualizados.numero_pasajeros,
        fecha_inicio_servicio: datosActualizados.fecha_inicio_servicio,
        horario_inicio_servicio: fixHora(
          datosActualizados.horario_inicio_servicio
        ),
        fecha_final_servicio: datosActualizados.fecha_final_servicio,
        horario_final_servicio: fixHora(
          datosActualizados.horario_final_servicio
        ),
        horario_final_real: fixHora(datosActualizados.horario_final_real),
        itinerario_detallado: datosActualizados.itinerario_detallado,
        direccion_retorno: datosActualizados.direccion_retorno,
        vehiculo_id: datosActualizados.vehiculo_id,
        marca: datosActualizados.marca,
        modelo: datosActualizados.modelo,
        placa: datosActualizados.placa,
        km_inicial: datosActualizados.km_inicial,
        km_final: datosActualizados.km_final,
        litros_consumidos: datosActualizados.litros_consumidos,
        rendimiento: datosActualizados.rendimiento,
        coordinador_id: datosActualizados.coordinador_id,
        guia_id: datosActualizados.guia_id,
      };

      await axios.put(
        `${API_CONFIG.BASE_URL}/ordenes-servicio/${datosActualizados.id}`,
        datosOrden,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        }
      );

      await cargarDatos();
      return Promise.resolve();
    } catch (error) {
      console.error("❌ Error al actualizar orden:", error);
      throw error;
    }
  };

  const manejarEliminarOrden = async (orden) => {
    if (!orden) {
      setOrdenAEliminar(null);
      return;
    }

    try {
      const token = localStorage.getItem("token");

      await axios.delete(
        `${API_CONFIG.BASE_URL}/ordenes-servicio/${orden.id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      await cargarDatos();
      setOrdenAEliminar(null);

      return Promise.resolve();
    } catch (error) {
      console.error("❌ Error al eliminar orden:", error);
      setOrdenAEliminar(null);
      throw error;
    }
  };

  const manejarRestaurar = async (orden) => {
    try {
      const token = localStorage.getItem("token");

      await axios.post(
        `${API_CONFIG.BASE_URL}/ordenes-servicio/${orden.id}/restore`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      await cargarDatos();
      setOrdenARestaurar(null);
    } catch (error) {
      console.error("❌ Error al restaurar orden:", error);
    }
  };

  const manejarEliminarDefinitivo = async (orden) => {
    try {
      const token = localStorage.getItem("token");

      await axios.delete(
        `${API_CONFIG.BASE_URL}/ordenes-servicio/${orden.id}/force`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      await cargarDatos();

      setOrdenAEliminarDefinitivo(null);
    } catch (error) {
      console.error("❌ Error al eliminar definitivamente orden:", error);
    }
  };

  const generarPDF = async (orden) => {
    try {
      const plantillaUrl = "/ORDENSERVICIO.pdf";
      const plantillaBytes = await fetch(plantillaUrl).then((res) =>
        res.arrayBuffer()
      );

      const pdfDoc = await PDFDocument.load(plantillaBytes);
      const pages = pdfDoc.getPages();
      const firstPage = pages[0];
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const toStr = (value) => {
        if (value === null || value === undefined) return "";
        return singleLinePdfText(value);
      };

      const toNum = (value) => {
        if (value === null || value === undefined || value === "") return "0";
        const num = Number(value);
        return isNaN(num) ? "0" : String(Math.trunc(num));
      };

      const fechaOrden = displayCalendarDate(orden.fecha_orden_servicio);

      firstPage.drawText(fechaOrden, {
        x: 70,
        y: 737,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(toStr(orden.folio), {
        x: 530,
        y: 718.5,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(toStr(orden.telefono_conductor), {
        x: 110,
        y: 668,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(toStr(orden.licencia_conductor), {
        x: 330,
        y: 671,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(toStr(orden.nombre_cliente), {
        x: 120,
        y: 641,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(toStr(orden.telefono_cliente), {
        x: 435,
        y: 639,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(toStr(orden.ciudad_origen), {
        x: 88,
        y: 606,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(toStr(orden.destino), {
        x: 285,
        y: 606,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(toNum(orden.numero_pasajeros), {
        x: 478,
        y: 606,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      const fechaInicio = displayCalendarDate(orden.fecha_inicio_servicio);

      firstPage.drawText(fechaInicio, {
        x: 160,
        y: 587,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(toStr(orden.horario_inicio_servicio), {
        x: 330,
        y: 586,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      const fechaFinal = displayCalendarDate(orden.fecha_final_servicio);

      firstPage.drawText(fechaFinal, {
        x: 160,
        y: 570,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(toStr(orden.punto_intermedio), {
        x: 150,
        y: 548,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      const lineas = wrapPdfText(orden.itinerario_detallado, font, 9, 450);
      const firstPageLines = 7;
      lineas.slice(0, firstPageLines).forEach((linea, i) => {
        firstPage.drawText(linea, { x: 100, y: 528 - i * 12, size: 9, font, color: rgb(0,0,0) });
      });
      const continuation = lineas.slice(firstPageLines);
      if (continuation.length) {
        firstPage.drawText('Itinerario: continúa en anexo.', { x: 100, y: 442, size: 8, font, color: rgb(0,0,0) });
        const { width, height } = firstPage.getSize();
        const capacity = Math.max(1, Math.floor((height-130)/12));
        for (let start = 0; start < continuation.length; start += capacity) {
          const page = pdfDoc.addPage([width,height]);
          page.drawText(`Orden ${toStr(orden.folio)} - Continuación del itinerario`, { x: 60, y: height-55, font: fontBold, size: 12 });
          continuation.slice(start,start+capacity).forEach((line,index) => {
            page.drawText(line, { x: 60, y: height-85-index*12, font, size: 9 });
          });
        }
      }

      firstPage.drawText(toStr(orden.direccion_retorno), {
        x: 150,
        y: 433,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      const nombreCompletoConduct = `${toStr(orden.nombre_conductor)} ${toStr(
        orden.apellido_paterno_conductor
      )} ${toStr(orden.apellido_materno_conductor)}`.trim();

      firstPage.drawText(nombreCompletoConduct, {
        x: 130,
        y: 683,
        size: 10,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(toStr(orden.marca), {
        x: 140,
        y: 392,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(toStr(orden.placa), {
        x: 213,
        y: 392,
        size: 7,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(`${toNum(orden.km_inicial)} Km`, {
        x: 130,
        y: 379,
        size: 8,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(`${toNum(orden.km_final)} Km`, {
        x: 205,
        y: 379,
        size: 8,
        font: font,
        color: rgb(0, 0, 0),
      });

      const kmRecorridos =
        orden.km_final && orden.km_inicial
          ? Math.trunc(orden.km_final - orden.km_inicial)
          : 0;

      firstPage.drawText(`${kmRecorridos} Km`, {
        x: 130,
        y: 365,
        size: 8,
        font: font,
        color: rgb(0, 0, 0),
      });

      firstPage.drawText(`${toNum(orden.litros_consumidos)} Litros`, {
        x: 130,
        y: 350,
        size: 9,
        font: font,
        color: rgb(0, 0, 0),
      });

      const pdfBytes = await pdfDoc.save();
      return pdfBytes;
    } catch (error) {
      console.error("Error al generar PDF:", error);
      throw error;
    }
  };

  const visualizarPDF = async (orden) => {
    try {
      setOrdenPDFActual(orden);
      setModalPDFAbierto(true);
      setPdfUrl(null);

      const pdfBytes = await generarPDF(orden);
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      setPdfUrl(url);
    } catch (error) {
      console.error("Error al visualizar PDF:", error);
      await mostrarAviso("Error al generar la previsualización del PDF.");
      cerrarModalPDF();
    }
  };

  const descargarPDF = async () => {
    try {
      if (!ordenPDFActual) return;

      const pdfBytes = await generarPDF(ordenPDFActual);
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Orden_${ordenPDFActual.folio}_${ordenPDFActual.fecha_inicio_servicio}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error al descargar PDF:", error);
      await mostrarAviso("Error al descargar el PDF. Por favor, intente nuevamente.");
    }
  };

  return (
    <div className="Ordenes-contenedor-principal tabla-gestion">
      <div className="Ordenes-encabezado">
        <div className="Ordenes-seccion-logo">
          <div className="Ordenes-lineas-decorativas">
            <div className="Ordenes-linea Ordenes-roja"></div>
            <div className="Ordenes-linea Ordenes-azul"></div>
            <div className="Ordenes-linea Ordenes-verde"></div>
            <div className="Ordenes-linea Ordenes-amarilla"></div>
          </div>
          <h1 className="Ordenes-titulo">Gestión de Órdenes</h1>
        </div>

        <div className="Ordenes-contenedor-estadisticas">
          <div className="Ordenes-estadistica">
            <div className="Ordenes-icono-estadistica-circular">
              <Users size={20} />
            </div>
            <div className="Ordenes-info-estadistica">
              <span className="Ordenes-label-estadistica">
                ACTIVAS: {ordenesActivos}
              </span>
            </div>
          </div>

          {rolUsuario === "admin" && (
            <div className="Ordenes-estadistica">
              <div className="Ordenes-icono-estadistica-cuadrado">
                <BarChart3 size={20} />
              </div>
              <div className="Ordenes-info-estadistica">
                <span className="Ordenes-label-estadistica">
                  INACTIVAS: {ordenesInactivos}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="Ordenes-controles">
        <div className="Ordenes-control-registros">
          <label htmlFor="registros">Mostrar</label>
          <Select
            id="registros"
            value={registrosPorPagina}
            onChange={manejarCambioRegistros}
            className="Ordenes-selector-registros"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </Select>
          <span>registros</span>
        </div>

        <div className="Ordenes-controles-derecha">
          <div className="Ordenes-control-busqueda">
            <label htmlFor="buscar">Buscar:</label>
            <div className="Ordenes-entrada-busqueda">
              <input
                type="text"
                id="buscar"
                placeholder="Buscar orden..."
                value={terminoBusqueda}
                onChange={manejarBusqueda}
                className="Ordenes-entrada-buscar"
              />
              <Search className="Ordenes-icono-buscar" size={18} />
            </div>
          </div>
        </div>
      </div>

      <div className="Ordenes-contenedor-tabla">
        {cargando ? (
          <div className="Ordenes-estado-cargando">
            <p>
              Cargando órdenes{" "}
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
        ) : ordenesPaginados.length === 0 ? (
          <div className="Ordenes-estado-vacio">
            <div className="Ordenes-icono-vacio">
              <FileText size={64} />
            </div>
            <h3 className="Ordenes-mensaje-vacio">No se encontraron órdenes</h3>
            <p className="Ordenes-submensaje-vacio">
              {terminoBusqueda
                ? "Intenta ajustar los filtros de búsqueda"
                : "No hay órdenes registradas en el sistema"}
            </p>
          </div>
        ) : (
          <DataTable className="Ordenes-tabla">
            <thead>
              <tr className="Ordenes-fila-encabezado">
                <th>FOLIO</th>
                <th>FECHA ORDEN</th>
                <th>CLIENTE</th>
                <th>ORIGEN</th>
                <th>DESTINO</th>
                <th>FECHA INICIO</th>
                <th>CONDUCTOR</th>
                <th>ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {ordenesPaginados.map((orden) => (
                <tr
                  key={orden.id}
                  className={`Ordenes-fila-orden ${!orden.activo ? "Ordenes-fila-inactiva" : ""
                    }`}
                >
                  <td data-label="Folio" className="Ordenes-columna-fecha">
                    <span className="Ordenes-badge-lead">{orden.folio}</span>
                  </td>
                  <td
                    data-label="Fecha Orden"
                    className="Ordenes-columna-fecha"
                  >
                    <span className="Ordenes-fecha">
                      {new Date(orden.fecha_orden_servicio).toLocaleDateString(
                        "es-MX"
                      )}
                    </span>
                  </td>
                  <td data-label="Cliente" className="Ordenes-columna-origen">
                    <span className="Ordenes-ubicaciones">
                      {orden.nombre_cliente}
                    </span>
                  </td>
                  <td data-label="Origen" className="Ordenes-columna-origen">
                    <span className="Ordenes-ubicacion">
                      {orden.ciudad_origen}
                    </span>
                  </td>
                  <td data-label="Destino" className="Ordenes-columna-destino">
                    <span className="Ordenes-ubicacion">{orden.destino}</span>
                  </td>
                  <td
                    data-label="Fecha Inicio"
                    className="Ordenes-columna-fecha"
                  >
                    <span className="Ordenes-fecha">
                      {new Date(orden.fecha_inicio_servicio).toLocaleDateString(
                        "es-MX"
                      )}
                    </span>
                  </td>
                  <td data-label="Conductor" className="Ordenes-columna-origen">
                    <span className="Ordenes-nombre-principal">
                      {orden.nombre_conductor}{" "}
                      {orden.apellido_paterno_conductor}
                    </span>
                  </td>
                  <td
                    data-label="Acciones"
                    className="Ordenes-columna-acciones"
                  >
                    <div className="Ordenes-botones-accion">
                      <button
                        className="Ordenes-boton-accion Ordenes-ver"
                        onClick={() => manejarAccion("ver", orden)}
                        title="Ver orden"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        className="Ordenes-boton-accion Ordenes-descargar"
                        onClick={() => manejarAccion("pdf", orden)}
                        title="Previsualizar y descargar orden"
                      >
                        <FileText size={16} />
                      </button>
                      {(permisos.includes("documentos.ordenes.editar") || rolUsuario === "admin") && (
                        <button
                          className="Ordenes-boton-accion Ordenes-editar"
                          onClick={() => manejarAccion("editar", orden)}
                          title="Editar orden"
                        >
                          <Edit size={16} />
                        </button>
                      )}
                      {rolUsuario === "admin" && !orden.activo && (
                        <button
                          className="Ordenes-boton-accion Ordenes-restaurar"
                          onClick={() => manejarAccion("restaurar", orden)}
                          title="Restaurar orden"
                        >
                          <RotateCcw size={16} />
                        </button>
                      )}

                      {(permisos.includes("documentos.ordenes.eliminar") || rolUsuario === "admin") && (
                        <button
                          className="Ordenes-boton-accion Ordenes-eliminar"
                          onClick={() => manejarAccion("eliminar", orden)}
                          title={
                            rolUsuario === "admin" && !orden.activo
                              ? "Eliminar definitivamente"
                              : "Desactivar orden"
                          }
                        >
                          <Trash2 size={16} />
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

      <div className="Ordenes-pie-tabla">
        {!cargando && ordenesPaginados.length > 0 && (
          <>
            <div className="Ordenes-informacion-registros">
              Mostrando registros del {indiceInicio + 1} al{" "}
              {Math.min(indiceFin, totalRegistros)} de un total de{" "}
              {totalRegistros} registros
              {terminoBusqueda && (
                <span className="Ordenes-texto-filtrado">
                  (filtrado de {datosOrdenes.length} registros totales)
                </span>
              )}
            </div>

            <div className="Ordenes-controles-paginacion">
              <button
                className="Ordenes-boton-paginacion"
                onClick={() => cambiarPagina(paginaActual - 1)}
                disabled={paginaActual === 1}
              >
                <ChevronLeft size={18} />
                Anterior
              </button>

              <div className="Ordenes-numeros-paginacion">
                {Array.from({ length: totalPaginas }, (_, i) => i + 1).map(
                  (numero) => (
                    <button
                      key={numero}
                      className={`Ordenes-numero-pagina ${paginaActual === numero ? "Ordenes-activo" : ""
                        }`}
                      onClick={() => cambiarPagina(numero)}
                    >
                      {numero}
                    </button>
                  )
                )}
              </div>

              <button
                className="Ordenes-boton-paginacion"
                onClick={() => cambiarPagina(paginaActual + 1)}
                disabled={paginaActual === totalPaginas}
              >
                Siguiente
                <ChevronRight size={18} />
              </button>
            </div>
          </>
        )}
      </div>

      <ModalVerOrden
        estaAbierto={modalVerAbierto}
        orden={ordenSeleccionado}
        alCerrar={cerrarModalVer}
      />

      <ModalEditarOrden
        estaAbierto={modalEditarAbierto}
        orden={ordenSeleccionado}
        alCerrar={cerrarModalEditar}
        alGuardar={manejarGuardarOrden}
        vehiculosDisponibles={vehiculosDisponibles}
        conductoresDisponibles={conductoresDisponibles}
        ordenesExistentes={datosOrdenes}
      />

      <ModalVisualizarPDF
        estaAbierto={modalPDFAbierto}
        pdfUrl={pdfUrl}
        orden={ordenPDFActual}
        alCerrar={cerrarModalPDF}
        alDescargar={descargarPDF}
      />

      {ordenAEliminar && (
        <ModalEliminarOrden
          orden={ordenAEliminar}
          alConfirmar={manejarEliminarOrden}
        />
      )}

      {ordenARestaurar && (
        <ModalRestaurarOrden
          orden={ordenARestaurar}
          alConfirmar={manejarRestaurar}
          alCancelar={() => setOrdenARestaurar(null)}
        />
      )}

      {ordenAEliminarDefinitivo && (
        <ModalEliminarDefinitivo
          orden={ordenAEliminarDefinitivo}
          alConfirmar={manejarEliminarDefinitivo}
          alCancelar={() => setOrdenAEliminarDefinitivo(null)}
        />
      )}
    </div>
  );
};

export default TablaOrdenes;
