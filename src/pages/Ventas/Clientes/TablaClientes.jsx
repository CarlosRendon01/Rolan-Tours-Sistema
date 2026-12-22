import { useMemo } from 'react';
import Select from "../../../components/ui/Select.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import { lazyDialog } from "../../../components/ui/lazyDialog.jsx";
import { mostrarAviso } from '../../../utils/dialogos.js';
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
const ModalServicio = lazyDialog(() => import("../Servicios/ModalServicio"));
import '../Servicios/ServiciosCliente.css';
import { Search, Edit, Eye, ChevronLeft, ChevronRight, Trash2, Users, BarChart3, RotateCcw, Filter, Plus } from 'lucide-react';
const ModalVerCliente = lazyDialog(() => import("./Modales/ModalVerCliente"));
const ModalCrearClienteLead = lazyDialog(() => import("./Modales/ModalCrearClienteLead"));
const ModalEditarCliente = lazyDialog(() => import("./Modales/ModalEditarCliente"));
const ModalEditarLead = lazyDialog(() => import("./Modales/ModalEditarLead"));
const ModalEliminarCliente = lazyDialog(() => import("./Modales/ModalEliminarCliente"));
const ModalRestaurarCliente = lazyDialog(() => import("./Modales/ModalRestaurarCliente"));
const ModalEliminarDefinitivo = lazyDialog(() => import("./Modales/ModalEliminarDefinitivo"));
import './TablaClientes.css';
import { API_CONFIG } from '../../../config/api';
import { useResponsive } from '../../../utils/useResponsive';

const TablaClientes = () => {
  const { ancho } = useResponsive();
  const tablaMovil = ancho <= 768;
  const [permisos, setPermisos] = useState([]);
  const [roles, setRoles] = useState([]);
  const [datosClientes, setDatosClientes] = useState([]);
  const [pipelines, setPipelines] = useState([]);


  const [filtroActivo, setFiltroActivo] = useState({
    pipeline_id: null,
    etapa_id: null,
    estado_lead: null
  });
  const [mostrarTodos, setMostrarTodos] = useState(true);

  const [paginaActual, setPaginaActual] = useState(1);
  const [registrosPorPagina, setRegistrosPorPagina] = useState(10);
  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);

  const [modalVerAbierto, setModalVerAbierto] = useState(false);
  const [modalCrearAbierto, setModalCrearAbierto] = useState(false);
  const [servicioContexto, setServicioContexto] = useState(null);
  const [avisoServicio, setAvisoServicio] = useState('');
  const [modalEditarAbierto, setModalEditarAbierto] = useState(false);
  const [leadEnEdicion, setLeadEnEdicion] = useState(null);
  const [clienteAEliminar, setClienteAEliminar] = useState(null);
  const [clienteARestaurar, setClienteARestaurar] = useState(null);
  const [clienteAEliminarDefinitivo, setClienteAEliminarDefinitivo] = useState(null);
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setCargando(false);
      return;
    }

    try {
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      setPermisos(userData.permisos || []);
      setRoles(userData.roles || []);

      cargarConfiguracionPipelines();
    } catch {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (pipelines.length > 0) {
      cargarClientes();
    }
  }, [filtroActivo, mostrarTodos, pipelines]);



  const esAdministrador = roles.includes('admin');

  const cargarConfiguracionPipelines = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_CONFIG.BASE_URL}/leads/pipelines-config`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });

      setPipelines(response.data.pipelines);
    } catch {
      setCargando(false);
      await mostrarAviso('No se pudo cargar la configuración de embudos.');
    }
  };

  const solicitudClientes = useRef(null);
  useEffect(() => () => solicitudClientes.current?.abort(), []);

  const cargarClientes = async () => {
    solicitudClientes.current?.abort();
    const controller = new AbortController();
    solicitudClientes.current = controller;
    try {
      setCargando(true);
      const token = localStorage.getItem('token');

      if (!token) {
        setCargando(false);
        return;
      }

      let url = `${API_CONFIG.BASE_URL}/clientes`;
      const params = new URLSearchParams();

      if (!mostrarTodos && filtroActivo.pipeline_id) {
        url = `${API_CONFIG.BASE_URL}/clientes/clientes-por-filtro`;
        params.append('pipeline_id', filtroActivo.pipeline_id);
        if (filtroActivo.etapa_id) params.append('etapa_id', filtroActivo.etapa_id);
        if (filtroActivo.estado_lead) {
          params.append('estado_lead', filtroActivo.estado_lead);
        }
      }

      const urlConParams = params.toString() ? `${url}?${params}` : url;

      const response = await axios.get(urlConParams, {
        signal: controller.signal,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });

      if (controller.signal.aborted) return;
      const clientes = response.data.clientes || response.data;
      const clientesOrdenados = [...clientes].sort((a, b) => b.id - a.id); // ← agregar
      setDatosClientes(clientesOrdenados);
    } catch (error) {
      if (controller.signal.aborted || axios.isCancel(error)) return;
      if (error.response?.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      } else {
        await mostrarAviso('Error al cargar clientes: ' + (error.response?.data?.error || error.message));
      }
    } finally {
      if (solicitudClientes.current === controller) setCargando(false);
    }
  };

  const seleccionarPipeline = (pipeline) => {
    setFiltroActivo({
      pipeline_id: pipeline.pipeline_id,
      etapa_id: pipeline.etapa_id,
      estado_lead: pipeline.estado
    });
    setMostrarTodos(false);
    setPaginaActual(1);
  };

  const mostrarTodosLosPipelines = () => {
    setMostrarTodos(true);
    setFiltroActivo({
      pipeline_id: null,
      etapa_id: null,
      estado_lead: null
    });
    setPaginaActual(1);
  };


  const manejarGuardarCliente = async (datosActualizados) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API_CONFIG.BASE_URL}/clientes/${datosActualizados.id}`,
        datosActualizados,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      await cargarClientes();
      cerrarModalEditar();
    } catch (error) {
      await mostrarAviso(error.response?.data?.error || 'Error al actualizar cliente');
      throw error;
    }
  };

  const manejarEliminarCliente = async (cliente) => {
    if (!cliente) {
      setClienteAEliminar(null);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.delete(
        `${API_CONFIG.BASE_URL}/clientes/${cliente.id}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      setClienteAEliminar(null);
      await cargarClientes();
    } catch (error) {
      await mostrarAviso(error.response?.data?.error || 'Error al desactivar cliente');
      setClienteAEliminar(null);
      throw error;
    }
  };

  const manejarRestaurar = async (cliente) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API_CONFIG.BASE_URL}/clientes/${cliente.id}/restore`,
        {},
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      setClienteARestaurar(null);
      await cargarClientes();
    } catch (error) {
      await mostrarAviso(error.response?.data?.error || 'Error al restaurar cliente');
    }
  };

  const manejarEliminarDefinitivo = async (cliente) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(
        `${API_CONFIG.BASE_URL}/clientes/${cliente.id}/force`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      setClienteAEliminarDefinitivo(null);
      await cargarClientes();
    } catch (error) {
      await mostrarAviso(error.response?.data?.error || 'Error al eliminar definitivamente cliente');
    }
  };

  const clientesFiltrados = useMemo(() => datosClientes.filter(cliente => {
    if (!cliente || !cliente.nombre) return false;

    if (!esAdministrador && !cliente.activo) {
      return false;
    }

    if (!terminoBusqueda) return true;

    const busqueda = terminoBusqueda.toLowerCase();
    return (
      cliente.nombre.toLowerCase().includes(busqueda) ||
      cliente.id.toString().includes(busqueda) ||
      (cliente.telefono && cliente.telefono.toLowerCase().includes(busqueda)) ||
      (cliente.email && cliente.email.toLowerCase().includes(busqueda)) ||
      (cliente.numero_lead && cliente.numero_lead.toLowerCase().includes(busqueda)) ||
      (clientContactChannel(cliente) && clientContactChannel(cliente).toLowerCase().includes(busqueda))
    );
  }), [datosClientes, esAdministrador, terminoBusqueda]);

  const totalRegistros = clientesFiltrados.length;
  const totalPaginas = Math.ceil(totalRegistros / registrosPorPagina);
  const indiceInicio = (paginaActual - 1) * registrosPorPagina;
  const indiceFin = indiceInicio + registrosPorPagina;
  const clientesPaginados = useMemo(() => clientesFiltrados.slice(indiceInicio, indiceFin), [clientesFiltrados, indiceInicio, indiceFin]);

  const clientesActivos = datosClientes.filter(c => c.activo).length;
  const clientesInactivos = datosClientes.filter(c => !c.activo).length;
  const totalLeads = datosClientes.reduce((sum, c) => sum + (c.leads?.length || 0), 0);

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

  const manejarAccion = (accion, cliente) => {
    switch (accion) {
      case 'ver':
        setClienteSeleccionado(cliente);
        setModalVerAbierto(true);
        break;
      case 'editar':
        setClienteSeleccionado(cliente);
        setModalEditarAbierto(true);
        break;
      case 'eliminar':
        if (esAdministrador && !cliente.activo) {
          setClienteAEliminarDefinitivo(cliente);
        } else {
          setClienteAEliminar(cliente);
        }
        break;
      case 'restaurar':
        setClienteARestaurar(cliente);
        break;
      default:
        break;
    }
  };

  const cerrarModalVer = () => {
    setModalVerAbierto(false);
    setClienteSeleccionado(null);
  };

  const cerrarModalEditar = () => {
    setModalEditarAbierto(false);
    setClienteSeleccionado(null);
  };



  if (!localStorage.getItem('token')) {
    return (
      <div style={{
        padding: '2rem',
        textAlign: 'center',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh'
      }}>
        <div>
          <h2>Por favor, inicia sesión</h2>
          <p>Debes iniciar sesión para acceder a esta página</p>
        </div>
      </div>
    );
  }

  return (
    <div className="clientes-contenedor-principal tabla-gestion">
      <div className="clientes-encabezado">
        <div className="clientes-seccion-logo">
          <div className="clientes-lineas-decorativas">
            <div className="clientes-linea clientes-roja"></div>
            <div className="clientes-linea clientes-azul"></div>
            <div className="clientes-linea clientes-verde"></div>
            <div className="clientes-linea clientes-amarilla"></div>
          </div>
          <h1 className="clientes-titulo">Gestión de Clientes y Leads</h1>
        </div>

        <div className="clientes-contenedor-estadisticas">
          <div className="clientes-estadistica">
            <div className="clientes-icono-estadistica-circular">
              <Users size={20} />
            </div>
            <div className="clientes-info-estadistica">
              <span className="clientes-label-estadistica">CLIENTES: {clientesActivos}</span>
            </div>
          </div>
          <div className="clientes-estadistica">
            <div className="clientes-icono-estadistica-cuadrado">
              <BarChart3 size={20} />
            </div>
            <div className="clientes-info-estadistica">
              <span className="clientes-label-estadistica">LEADS: {totalLeads}</span>
            </div>
          </div>
          {esAdministrador && (
            <div className="clientes-estadistica">
              <div className="clientes-icono-estadistica-cuadrado">
                <BarChart3 size={20} />
              </div>
              <div className="clientes-info-estadistica">
                <span className="clientes-label-estadistica">INACTIVOS: {clientesInactivos}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {avisoServicio && <p role="status" className="servicios-aviso">{avisoServicio}</p>}
      <div className="clientes-contenedor-filtros">
        <button
          onClick={mostrarTodosLosPipelines}
          className={mostrarTodos ? 'clientes-filtro-activo' : 'clientes-filtro-inactivo'}
        >
          <Filter size={16} />
          Todos los Pipelines
        </button>

        {pipelines.map((pipeline) => {
          const esActivo = !mostrarTodos && filtroActivo.pipeline_id === pipeline.pipeline_id;
          return (
            <button
              key={pipeline.pipeline_id}
              onClick={() => seleccionarPipeline(pipeline)}
              className={esActivo ? 'clientes-filtro-activo' : 'clientes-filtro-inactivo'}
            >
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                <span>{pipeline.nombre}</span>
                <span style={{
                  fontSize: '0.75rem',
                  opacity: esActivo ? 1 : 0.7,
                  marginTop: '0.25rem'
                }}>
                  Todas las etapas abiertas
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="clientes-controles">
        <div className="clientes-control-registros">
          <label htmlFor="registros">Mostrar</label>
          <Select
            id="registros"
            value={registrosPorPagina}
            onChange={manejarCambioRegistros}
            className="clientes-selector-registros"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </Select>
          <span>registros</span>
        </div>

        <div className="clientes-controles-derecha">
          {(esAdministrador || permisos.includes('ventas.clientes.editar')) && (
            <button type="button" className="clientes-boton-nuevo" onClick={() => setModalCrearAbierto(true)}>
              <Plus size={18} /> Añadir cliente con lead
            </button>
          )}
          <div className="clientes-control-busqueda">
            <label htmlFor="buscar">Buscar:</label>
            <div className="clientes-entrada-busqueda">
              <input
                type="text"
                id="buscar"
                placeholder="Buscar cliente..."
                value={terminoBusqueda}
                onChange={manejarBusqueda}
                className="clientes-entrada-buscar"
              />
              <Search className="clientes-icono-buscar" size={18} />
            </div>
          </div>
        </div>
      </div>

      <div className="clientes-contenedor-tabla">
        <DataTable className="clientes-tabla">
          <thead>
            <tr className="clientes-fila-encabezado">
              <th>ID</th>
              <th>NOMBRE</th>
              <th>TELÉFONO</th>
              <th>CANAL CONTACTO</th>
              <th>LEADS</th>
              <th>ESTADO LEAD</th>
              <th>ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {cargando ? (
              <tr>
                <td colSpan="7" className="clientes-mensaje-cargando">
                  Cargando la información de los clientes{'…'}
                </td>
              </tr>
            ) : clientesPaginados.length === 0 ? (
              <tr>
                <td colSpan="7" className="clientes-sin-resultados">
                  No se encontraron clientes
                </td>
              </tr>
            ) : (

              clientesPaginados.map((cliente, index) => {
                const leads = cliente.leads || [];
                const numLeads = tablaMovil ? 1 : leads.length;

                return leads.length > 0 ? (
                  leads.map((lead, leadIndex) => (
                    <tr
                      key={`${cliente.id}-${lead.id}`}
                      className="clientes-fila-cliente"
                      style={{ animationDelay: `${(index + leadIndex) * 0.05}s` }}
                    >
                      {(leadIndex === 0 || tablaMovil) && (
                        <>
                          <td data-label="ID" className="clientes-columna-id" rowSpan={numLeads}>
                            <span className="clientes-badge-id">#{cliente.id.toString().padStart(3, '0')}</span>
                          </td>
                          <td data-label="Nombre" className="clientes-columna-nombre" rowSpan={numLeads}>
                            <div className="clientes-info-usuario">
                              <div className="clientes-avatar">
                                <Users size={16} />
                              </div>
                              <div className="clientes-datos-usuario">
                                <span className="clientes-nombre-principal">{cliente.nombre}</span>
                                <span className="clientes-subtexto">
                                  {cliente.activo ? 'Cliente activo' : 'Cliente inactivo'}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td data-label="Teléfono" className="clientes-columna-telefono" rowSpan={numLeads}>
                            <span className="clientes-telefono">{cliente.telefono}</span>
                          </td>
                          <td data-label="Canal Contacto" className="clientes-columna-canal" rowSpan={numLeads}>
                            <span className={`clientes-badge-canal ${clientContactChannel(cliente) ? `clientes-canal-${clientContactChannel(cliente).toLowerCase().replace(' ', '-')}` : 'clientes-canal-sin-datos'}`}>
                              {clientContactChannel(cliente) || 'Sin canal'}
                            </span>
                          </td>
                        </>
                      )}

                      <td data-label="Lead" className="clientes-columna-lead">
                        <div style={{ fontSize: '0.9rem' }}>
                          <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>{lead.nombre}</div>
                          <div className="clientes-datos-lead" style={{ fontSize: '0.8rem' }}>
                            Embudo: {lead.pipeline_nombre || 'Sin dato'} | Etapa: {lead.etapa_nombre || 'Sin dato'}
                          </div>
                          {lead.precio && (
                            <div className="clientes-precio-lead" style={{ fontSize: '0.85rem', fontWeight: '600' }}>
                              ${lead.precio.toLocaleString()}
                            </div>
                          )}
                        </div>
                        <div className="clientes-servicios-lead">
                          {cliente.activo && (esAdministrador || permisos.includes('ventas.clientes.editar')) && <button type="button" onClick={() => setLeadEnEdicion(lead)}><Edit size={14}/>Editar lead</button>}
                          {cliente.activo && (esAdministrador || permisos.includes('ventas.servicios.editar')) && <button type="button" onClick={() => { setServicioContexto({ cliente, lead }); setAvisoServicio(''); }}><Plus size={14}/>Añadir servicio</button>}
                          {permisos.includes('ventas.servicios.ver') && <Link to={`/servicios-clientes?cliente_id=${cliente.id}&lead_id=${lead.id}`}><Eye size={14}/>Ver servicios</Link>}
                        </div>
                      </td>

                      <td data-label="Estado Lead" className="clientes-columna-estado">
                        <button type="button" className="clientes-boton-etapa" disabled={!(esAdministrador || permisos.includes('ventas.clientes.editar'))} onClick={() => setLeadEnEdicion(lead)}>{lead.estado_lead || 'contactado'} · Cambiar etapa</button>
                      </td>

                      {(leadIndex === 0 || tablaMovil) && (
                        <td data-label="Acciones" className="clientes-columna-acciones" rowSpan={numLeads}>
                          <div className="clientes-botones-accion">
                            <button
                              className="clientes-boton-accion clientes-ver"
                              onClick={() => manejarAccion('ver', cliente)}
                              title="Ver cliente"
                            >
                              <Eye size={16} />
                            </button>

                            {(permisos.includes('ventas.clientes.editar') && cliente.activo) && (
                              <button
                                className="clientes-boton-accion clientes-editar"
                                onClick={() => manejarAccion('editar', cliente)}
                                title="Editar cliente"
                              >
                                <Edit size={16} />
                              </button>
                            )}

                            {esAdministrador && !cliente.activo && (
                              <button
                                className="clientes-boton-accion clientes-restaurar"
                                onClick={() => manejarAccion('restaurar', cliente)}
                                title="Restaurar cliente"
                                style={{
                                  background: 'linear-gradient(45deg, #28a745, #218838)',
                                  color: 'white'
                                }}
                              >
                                <RotateCcw size={16} />
                              </button>
                            )}

                            {(permisos.includes('ventas.clientes.eliminar')) && (
                              <button
                                className="clientes-boton-accion clientes-eliminar"
                                onClick={() => manejarAccion('eliminar', cliente)}
                                title={esAdministrador && !cliente.activo ? 'Eliminar definitivamente' : 'Desactivar cliente'}
                              >
                                <Trash2 size={16} />
                              </button>
                            )}

                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr key={cliente.id} className="clientes-fila-cliente" style={{ background: '#fff3cd' }}>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '1rem' }}>
                      Cliente sin leads en los pipelines configurados
                    </td>
                  </tr>
                );
              }
              )
            )
            }
          </tbody>
        </DataTable>
      </div>

      <div className="clientes-pie-tabla">
        <div className="clientes-informacion-registros">
          Mostrando registros del {indiceInicio + 1} al {Math.min(indiceFin, totalRegistros)} de un total de {totalRegistros} registros
          {terminoBusqueda && (
            <span className="clientes-info-filtro" style={{ marginLeft: '0.5rem' }}>
              (filtrado de {datosClientes.length} registros totales)
            </span>
          )}
        </div>

        <div className="clientes-controles-paginacion">
          <button
            className="clientes-boton-paginacion"
            onClick={() => cambiarPagina(paginaActual - 1)}
            disabled={paginaActual === 1}
          >
            <ChevronLeft size={18} />
            Anterior
          </button>

          <div className="clientes-numeros-paginacion">
            {(() => {
              const botonesPorBloque = 5;
              const bloqueActual = Math.floor((paginaActual - 1) / botonesPorBloque);
              const inicio = bloqueActual * botonesPorBloque + 1;
              const fin = Math.min(inicio + botonesPorBloque - 1, totalPaginas);
              const paginasVisibles = Array.from({ length: fin - inicio + 1 }, (_, i) => inicio + i);

              return (
                <>
                  {inicio > 1 && (
                    <button
                      className="clientes-numero-pagina"
                      onClick={() => cambiarPagina(inicio - 1)}
                    >
                      ...
                    </button>
                  )}
                  {paginasVisibles.map((numero) => (
                    <button
                      key={numero}
                      className={`clientes-numero-pagina ${paginaActual === numero ? 'clientes-activo' : ''}`}
                      onClick={() => cambiarPagina(numero)}
                    >
                      {numero}
                    </button>
                  ))}
                  {fin < totalPaginas && (
                    <button
                      className="clientes-numero-pagina"
                      onClick={() => cambiarPagina(fin + 1)}
                    >
                      ...
                    </button>
                  )}
                </>
              );
            })()}
          </div>

          <button
            className="clientes-boton-paginacion"
            onClick={() => cambiarPagina(paginaActual + 1)}
            disabled={paginaActual === totalPaginas}
          >
            Siguiente
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {servicioContexto && <ModalServicio cliente={servicioContexto.cliente} lead={servicioContexto.lead} onClose={() => setServicioContexto(null)} onSaved={(service) => setAvisoServicio(service?.kommo_description?.message || 'Servicio añadido al lead correctamente. Puedes consultarlo en Ver servicios.')} />}
      {modalCrearAbierto && (
        <ModalCrearClienteLead
          onClose={() => setModalCrearAbierto(false)}
          onSaved={() => {
            setMostrarTodos(true);
            setFiltroActivo({ pipeline_id: null, etapa_id: null, estado_lead: null });
            setPaginaActual(1);
          }}
        />
      )}

      {leadEnEdicion && (
        <ModalEditarLead lead={leadEnEdicion} onClose={() => setLeadEnEdicion(null)} onSaved={async () => {
          await cargarClientes();
          setAvisoServicio('Lead actualizado en Kommo y en el sistema. Si cambió de etapa, puede salir del filtro actual.');
        }}/>
      )}
      <ModalVerCliente
        estaAbierto={modalVerAbierto}
        cliente={clienteSeleccionado}
        alCerrar={cerrarModalVer}
        puedeEditar={esAdministrador || permisos.includes('ventas.clientes.editar')}
        onAssigned={async () => {
          const token = localStorage.getItem('token');
          const response = await axios.get(`${API_CONFIG.BASE_URL}/clientes/${clienteSeleccionado.id}`, { headers: { Authorization: `Bearer ${token}` } });
          setClienteSeleccionado(response.data);
          await cargarClientes();
        }}
      />

      <ModalEditarCliente
        estaAbierto={modalEditarAbierto}
        cliente={clienteSeleccionado}
        alCerrar={cerrarModalEditar}
        alGuardar={manejarGuardarCliente}
      />

      {clienteAEliminar && (
        <ModalEliminarCliente
          cliente={clienteAEliminar}
          alConfirmar={manejarEliminarCliente}
          esAdministrador={esAdministrador}
        />
      )}

      {clienteARestaurar && (
        <ModalRestaurarCliente
          cliente={clienteARestaurar}
          alConfirmar={manejarRestaurar}
          alCancelar={() => setClienteARestaurar(null)}
        />
      )}

      {clienteAEliminarDefinitivo && (
        <ModalEliminarDefinitivo
          cliente={clienteAEliminarDefinitivo}
          alConfirmar={manejarEliminarDefinitivo}
          alCancelar={() => setClienteAEliminarDefinitivo(null)}
        />
      )}

    </div>
  );
};

export default TablaClientes;
import { clientContactChannel } from './contactFields';
