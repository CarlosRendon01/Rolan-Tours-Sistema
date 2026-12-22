import { useMemo } from 'react';
import Select from "../../../components/ui/Select.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import { lazyDialog } from "../../../components/ui/lazyDialog.jsx";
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
const ModalVerContrato = lazyDialog(() => import("./Modales/ModalVerContrato"));
const ModalEditarContrato = lazyDialog(() => import("./Modales/ModalEditarContrato"));
const ModalEliminarContrato = lazyDialog(() => import("./Modales/ModalEliminarContrato"));
const ModalRestaurarContrato = lazyDialog(() => import("./Modales/ModalRestaurarContrato"));
const ModalEliminarDefinitivo = lazyDialog(() => import("./Modales/ModalEliminarDefinitivo"));
const ModalDocumentoWord = lazyDialog(() => import("../../../components/ModalDocumentoWord"));
import "./TablaContratos.css";
import { API_CONFIG } from "../../../config/api";

const TablaContratos = () => {
  const [rolUsuario] = useState(
    localStorage.getItem("rol") || "vendedor"
  );

  const [paginaActual, setPaginaActual] = useState(1);
  const [registrosPorPagina, setRegistrosPorPagina] = useState(10);
  const [terminoBusqueda, setTerminoBusqueda] = useState("");
  const [modalVerAbierto, setModalVerAbierto] = useState(false);
  const [modalEditarAbierto, setModalEditarAbierto] = useState(false);
  const [contratoAEliminar, setContratoAEliminar] = useState(null);
  const [contratoARestaurar, setContratoARestaurar] = useState(null);
  const [contratoAEliminarDefinitivo, setContratoAEliminarDefinitivo] =
    useState(null);
  const [contratoSeleccionado, setContratoSeleccionado] = useState(null);
  const [documentoWord, setDocumentoWord] = useState(null);

  const [datosContratos, setDatosContratos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [permisos] = useState(localStorage.getItem("permisos") || "");

  useEffect(() => {
    cargarContratos();
  }, []);

  const cargarContratos = async () => {
    try {
      setCargando(true);
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_CONFIG.BASE_URL}/contratos`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      setDatosContratos(response.data);
    } catch (error) {
      console.error("❌ Error al cargar contratos:", error);
    } finally {
      setCargando(false);
    }
  };

  const contratosFiltrados = useMemo(() => datosContratos.filter((contrato) => {
    if (rolUsuario === "admin" && !contrato.activo) {
      return true;
    }

    const busqueda = terminoBusqueda.toLowerCase();
    return (
      contrato.id.toString().includes(busqueda) ||
      (contrato.nombre_cliente &&
        contrato.nombre_cliente.toLowerCase().includes(busqueda)) ||
      (contrato.ciudad_origen &&
        contrato.ciudad_origen.toLowerCase().includes(busqueda)) ||
      (contrato.destino && contrato.destino.toLowerCase().includes(busqueda)) ||
      (contrato.punto_intermedio &&
        contrato.punto_intermedio.toLowerCase().includes(busqueda)) ||
      (contrato.numero_pasajeros &&
        contrato.numero_pasajeros.toString().includes(busqueda)) ||
      (contrato.fecha_inicio_servicio &&
        contrato.fecha_inicio_servicio.includes(busqueda))
    );
  }), [datosContratos, rolUsuario, terminoBusqueda]);

  const totalRegistros = contratosFiltrados.length;
  const totalPaginas = Math.ceil(totalRegistros / registrosPorPagina);
  const indiceInicio = (paginaActual - 1) * registrosPorPagina;
  const indiceFin = indiceInicio + registrosPorPagina;
  const contratosPaginados = useMemo(() => contratosFiltrados.slice(indiceInicio, indiceFin), [contratosFiltrados, indiceInicio, indiceFin]);
  const contratosActivos = datosContratos.filter((c) => c.activo).length;
  const contratosInactivos = datosContratos.filter((c) => !c.activo).length;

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

  const manejarAccion = (accion, contrato) => {
    switch (accion) {
      case "ver":
        setContratoSeleccionado(contrato);
        setModalVerAbierto(true);
        break;
      case "editar":
        setContratoSeleccionado(contrato);
        setModalEditarAbierto(true);
        break;
      case "word":
        setDocumentoWord(contrato);
        break;
      case "eliminar":
        if (rolUsuario === "admin" && !contrato.activo) {
          setContratoAEliminarDefinitivo(contrato);
        } else {
          setContratoAEliminar(contrato);
        }
        break;
      case "restaurar":
        setContratoARestaurar(contrato);
        break;
      default:
        break;
    }
  };

  const cerrarModalVer = () => {
    setModalVerAbierto(false);
    setContratoSeleccionado(null);
  };

  const cerrarModalEditar = () => {
    setModalEditarAbierto(false);
    setContratoSeleccionado(null);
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

  const fixArray = (value) => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    return value.split(",").map((v) => v.trim());
  };

  const manejarGuardarContrato = async (datosActualizados) => {
    try {
      const token = localStorage.getItem("token");

      const datosContrato = {
        representante_empresa: datosActualizados.representante_empresa,
        domicilio: datosActualizados.domicilio,
        nombre_cliente: datosActualizados.nombre_cliente,
        nacionalidad: datosActualizados.nacionalidad,
        rfc: datosActualizados.rfc,
        telefono_cliente: datosActualizados.telefono_cliente,
        ciudad_origen: datosActualizados.ciudad_origen,
        punto_intermedio: datosActualizados.punto_intermedio,
        destino: datosActualizados.destino,
        tipo_pasaje: datosActualizados.tipo_pasaje,
        otro_tipo_pasaje_especificacion:
          datosActualizados.otro_tipo_pasaje_especificacion,
        n_unidades_contratadas: datosActualizados.n_unidades_contratadas,
        numero_pasajeros: datosActualizados.numero_pasajeros,
        fecha_inicio_servicio: datosActualizados.fecha_inicio_servicio,
        horario_inicio_servicio: fixHora(
          datosActualizados.horario_inicio_servicio
        ),
        fecha_final_servicio: datosActualizados.fecha_final_servicio,
        horario_final_servicio: fixHora(
          datosActualizados.horario_final_servicio
        ),
        itinerario_detallado: datosActualizados.itinerario_detallado,
        importe_servicio: datosActualizados.importe_servicio,
        anticipo: datosActualizados.anticipo,
        fecha_liquidacion: datosActualizados.fecha_liquidacion,
        costos_cubiertos: fixArray(datosActualizados.costos_cubiertos),
        otro_costo_especificacion: datosActualizados.otro_costo_especificacion,
        marca_vehiculo: datosActualizados.marca_vehiculo,
        modelo_vehiculo: datosActualizados.modelo_vehiculo,
        placa_vehiculo: datosActualizados.placa_vehiculo,
        capacidad_vehiculo: datosActualizados.capacidad_vehiculo,
        aire_acondicionado: datosActualizados.aire_acondicionado,
        asientos_reclinables: datosActualizados.asientos_reclinables,
      };

      await axios.put(
        `${API_CONFIG.BASE_URL}/contratos/${datosActualizados.id}`,
        datosContrato,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        }
      );

      await cargarContratos();

      return Promise.resolve();
    } catch (error) {
      console.error("❌ Error al actualizar contrato:", error);
      throw error;
    }
  };

  const manejarEliminarContrato = async (contrato) => {
    if (!contrato) {
      setContratoAEliminar(null);
      return;
    }

    try {
      const token = localStorage.getItem("token");

      await axios.delete(`${API_CONFIG.BASE_URL}/contratos/${contrato.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      await cargarContratos();

      setContratoAEliminar(null);
      return Promise.resolve();
    } catch (error) {
      console.error("❌ Error al eliminar contrato:", error);
      setContratoAEliminar(null);
      throw error;
    }
  };

  const manejarRestaurar = async (contrato) => {
    try {
      const token = localStorage.getItem("token");

      await axios.post(
        `${API_CONFIG.BASE_URL}/contratos/${contrato.id}/restore`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      await cargarContratos();

      setContratoARestaurar(null);
    } catch (error) {
      console.error("❌ Error al restaurar contrato:", error);
    }
  };

  const manejarEliminarDefinitivo = async (contrato) => {
    try {
      const token = localStorage.getItem("token");

      await axios.delete(
        `${API_CONFIG.BASE_URL}/contratos/${contrato.id}/force`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      await cargarContratos();

      setContratoAEliminarDefinitivo(null);
    } catch (error) {
      console.error("❌ Error al eliminar definitivamente contrato:", error);
    }
  };


  return (
    <div className="Contratos-contenedor-principal tabla-gestion">
      <div className="Contratos-encabezado">
        <div className="Contratos-seccion-logo">
          <div className="Contratos-lineas-decorativas">
            <div className="Contratos-linea Contratos-roja"></div>
            <div className="Contratos-linea Contratos-azul"></div>
            <div className="Contratos-linea Contratos-verde"></div>
            <div className="Contratos-linea Contratos-amarilla"></div>
          </div>
          <h1 className="Contratos-titulo">Gestión de Contratos</h1>
        </div>

        <div className="Contratos-contenedor-estadisticas">
          <div className="Contratos-estadistica">
            <div className="Contratos-icono-estadistica-circular">
              <Users size={20} />
            </div>
            <div className="Contratos-info-estadistica">
              <span className="Contratos-label-estadistica">
                ACTIVOS: {contratosActivos}
              </span>
            </div>
          </div>

          {rolUsuario === "admin" && (
            <div className="Contratos-estadistica">
              <div className="Contratos-icono-estadistica-cuadrado">
                <BarChart3 size={20} />
              </div>
              <div className="Contratos-info-estadistica">
                <span className="Contratos-label-estadistica">
                  INACTIVOS: {contratosInactivos}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="Contratos-controles">
        <div className="Contratos-control-registros">
          <label htmlFor="registros">Mostrar</label>
          <Select
            id="registros"
            value={registrosPorPagina}
            onChange={manejarCambioRegistros}
            className="Contratos-selector-registros"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </Select>
          <span>registros</span>
        </div>

        <div className="Contratos-controles-derecha">
          <div className="Contratos-control-busqueda">
            <label htmlFor="buscar">Buscar:</label>
            <div className="Contratos-entrada-busqueda">
              <input
                type="text"
                id="buscar"
                placeholder="Buscar contrato..."
                value={terminoBusqueda}
                onChange={manejarBusqueda}
                className="Contratos-entrada-buscar"
              />
              <Search className="Contratos-icono-buscar" size={18} />
            </div>
          </div>
        </div>
      </div>

      <div className="Contratos-contenedor-tabla">
        {cargando ? (
          <div className="Contratos-estado-cargando">
            <p>
              Cargando contratos{" "}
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
        ) : contratosPaginados.length === 0 ? (
          <div className="Contratos-estado-vacio">
            <div className="Contratos-icono-vacio">
              <FileText size={64} />
            </div>
            <h3 className="Contratos-mensaje-vacio">
              No se encontraron contratos
            </h3>
            <p className="Contratos-submensaje-vacio">
              {terminoBusqueda
                ? "Intenta ajustar los filtros de búsqueda"
                : "No hay contratos registrados en el sistema"}
            </p>
          </div>
        ) : (
          <DataTable className="Contratos-tabla">
            <thead>
              <tr className="Contratos-fila-encabezado">
                <th>ID</th>
                <th>CLIENTE</th>
                <th>FECHA INICIO</th>
                <th>FECHA FINAL</th>
                <th>PASAJEROS</th>
                <th>ORIGEN</th>
                <th>DESTINO</th>
                <th>ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {contratosPaginados.map((contrato, index) => (
                <tr
                  key={contrato.id}
                  className="Contratos-fila-contrato"
                  style={{
                    animationDelay: `${index * 0.1}s`,
                    background: contrato.activo ? "white" : "#f8d7da",
                  }}
                >
                  <td data-label="ID" className="Contratos-columna-id">
                    <span className="Contratos-badge-id">
                      #{contrato.id.toString().padStart(3, "0")}
                    </span>
                  </td>
                  <td data-label="Cliente">
                    <span style={{ fontWeight: 600 }}>
                      {contrato.nombre_cliente}
                    </span>
                  </td>
                  <td data-label="Fecha Inicio">
                    <span className="Contratos-fecha">
                      {new Date(
                        contrato.fecha_inicio_servicio
                      ).toLocaleDateString("es-MX")}
                    </span>
                  </td>
                  <td data-label="Fecha Final">
                    <span className="Contratos-fecha">
                      {new Date(
                        contrato.fecha_final_servicio
                      ).toLocaleDateString("es-MX")}
                    </span>
                  </td>
                  <td data-label="Pasajeros">
                    <span className="Contratos-badge-hora">
                      {contrato.numero_pasajeros}
                    </span>
                  </td>
                  <td data-label="Origen">
                    <span className="Contratos-ubicacion">
                      {contrato.ciudad_origen}
                    </span>
                  </td>
                  <td data-label="Destino">
                    <span className="Contratos-ubicacion">
                      {contrato.destino}
                    </span>
                  </td>
                  <td
                    data-label="Acciones"
                    className="Contratos-columna-acciones"
                  >
                    <div className="Contratos-botones-accion">
                      <button
                        className="Contratos-boton-accion Contratos-ver"
                        onClick={() => manejarAccion("ver", contrato)}
                        title="Ver contrato"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        className="Contratos-boton-accion Contratos-descargar"
                        onClick={() => manejarAccion("word", contrato)}
                        title="Previsualizar contrato y descargar Word"
                      >
                        <FileText size={16} />
                      </button>
                      {(permisos.includes('documentos.contratos.editar') || rolUsuario === "admin") && (
                        <button
                          className="Contratos-boton-accion Contratos-editar"
                          onClick={() => manejarAccion("editar", contrato)}
                          title="Editar contrato"
                        >
                          <Edit size={16} />
                        </button>
                      )}

                      {rolUsuario === "admin" && !contrato.activo && (
                        <button
                          className="Contratos-boton-accion Contratos-restaurar"
                          onClick={() => manejarAccion("restaurar", contrato)}
                          title="Restaurar contrato"
                          style={{
                            background:
                              "linear-gradient(45deg, #28a745, #218838)",
                            color: "white",
                          }}
                        >
                          <RotateCcw size={16} />
                        </button>
                      )}

                      {(permisos.includes('documentos.contratos.eliminar') || rolUsuario === "admin") && (
                        <button
                          className="Contratos-boton-accion Contratos-eliminar"
                          onClick={() => manejarAccion("eliminar", contrato)}
                          title={
                            rolUsuario === "admin" && !contrato.activo
                              ? "Eliminar definitivamente"
                              : "Desactivar contrato"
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

      <div className="Contratos-pie-tabla">
        {!cargando && contratosPaginados.length > 0 && (
          <>
            <div className="Contratos-informacion-registros">
              Mostrando registros del {indiceInicio + 1} al{" "}
              {Math.min(indiceFin, totalRegistros)} de un total de{" "}
              {totalRegistros} registros
              {terminoBusqueda && (
                <span style={{ color: "#6c757d", marginLeft: "0.5rem" }}>
                  (filtrado de {datosContratos.length} registros totales)
                </span>
              )}
            </div>

            <div className="Contratos-controles-paginacion">
              <button
                className="Contratos-boton-paginacion"
                onClick={() => cambiarPagina(paginaActual - 1)}
                disabled={paginaActual === 1}
              >
                <ChevronLeft size={18} />
                Anterior
              </button>

              <div className="Contratos-numeros-paginacion">
                {Array.from({ length: totalPaginas }, (_, i) => i + 1).map(
                  (numero) => (
                    <button
                      key={numero}
                      className={`Contratos-numero-pagina ${paginaActual === numero ? "Contratos-activo" : ""
                        }`}
                      onClick={() => cambiarPagina(numero)}
                    >
                      {numero}
                    </button>
                  )
                )}
              </div>

              <button
                className="Contratos-boton-paginacion"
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

      <ModalVerContrato
        estaAbierto={modalVerAbierto}
        contrato={contratoSeleccionado}
        alCerrar={cerrarModalVer}
      />

      <ModalEditarContrato
        estaAbierto={modalEditarAbierto}
        contrato={contratoSeleccionado}
        alCerrar={cerrarModalEditar}
        alGuardar={manejarGuardarContrato}
      />



      {contratoAEliminar && (
        <ModalEliminarContrato
          contrato={contratoAEliminar}
          alConfirmar={manejarEliminarContrato}
        />
      )}

      {contratoARestaurar && (
        <ModalRestaurarContrato
          contrato={contratoARestaurar}
          alConfirmar={manejarRestaurar}
          alCancelar={() => setContratoARestaurar(null)}
        />
      )}

      {contratoAEliminarDefinitivo && (
        <ModalEliminarDefinitivo
          contrato={contratoAEliminarDefinitivo}
          alConfirmar={manejarEliminarDefinitivo}
          alCancelar={() => setContratoAEliminarDefinitivo(null)}
        />
      )}
      {documentoWord && <ModalDocumentoWord
        key={documentoWord.id}
        recurso="contratos"
        documento={documentoWord}
        alCerrar={() => setDocumentoWord(null)}
      />}
    </div>
  );
};

export default TablaContratos;
