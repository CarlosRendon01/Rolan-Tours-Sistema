import { useEffect, useState } from 'react';
import axios from 'axios';
import { Save, X } from 'lucide-react';
import ModalShell from '../../../../components/ui/ModalShell';
import Form from '../../../../components/ui/Form';
import Select from '../../../../components/ui/Select';
import { API_CONFIG } from '../../../../config/api';
import './ModalNuevoPago.css';

const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

export default function ModalNuevoPago({ abierto, onCerrar, onGuardar }) {
  const [servicios, setServicios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [formulario, setFormulario] = useState({
    servicio_id: '', numero_contrato: `PLAN-${Date.now()}`, numero_abonos: 1,
    frecuencia_pago: 'mensual', fecha_inicio: '', fecha_finalizacion: '', observaciones: '',
  });

  useEffect(() => {
    if (!abierto) return;
    const controller = new AbortController();
    setCargando(true);
    axios.get(`${API_CONFIG.BASE_URL}/servicios`, {
      signal: controller.signal,
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    }).then(({ data }) => {
      const registros = Array.isArray(data) ? data : data.data || [];
      setServicios(registros.filter((servicio) => servicio.activo !== false && !servicio.deleted_at && !(servicio.pagos || []).length));
    }).catch((cause) => {
      if (!axios.isCancel(cause)) setError('No se pudieron cargar los servicios disponibles.');
    }).finally(() => {
      if (!controller.signal.aborted) setCargando(false);
    });
    return () => controller.abort();
  }, [abierto]);

  const servicio = servicios.find((item) => String(item.id) === formulario.servicio_id);
  const total = Number(servicio?.total || 0);
  const cambiar = (event) => {
    const { name, value } = event.target;
    setFormulario((actual) => ({ ...actual, [name]: value }));
  };
  const cerrar = () => { if (!guardando) onCerrar(); };
  const guardar = async (event) => {
    event.preventDefault();
    if (!servicio || guardando) return;
    setGuardando(true);
    setError('');
    try {
      await axios.post(`${API_CONFIG.BASE_URL}/pagos`, {
        ...formulario,
        servicio_id: servicio.id,
        cliente_id: servicio.cliente_id,
        monto_total: total,
        numero_abonos: Number(formulario.numero_abonos),
        abono_minimo: Math.ceil(total / Number(formulario.numero_abonos) * 100) / 100,
        fecha_inicio: formulario.fecha_inicio || null,
        fecha_finalizacion: formulario.fecha_finalizacion || null,
        observaciones: formulario.observaciones || null,
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      await onGuardar?.();
      onCerrar();
    } catch (cause) {
      setError(Object.values(cause.response?.data?.errors || {}).flat().join(' ') || cause.response?.data?.message || cause.response?.data?.error || 'No se pudo crear el plan de pago.');
    } finally {
      setGuardando(false);
    }
  };

  if (!abierto) return null;
  return <ModalShell owner="ventas-pagos-modalesabonos-modalnuevopago" className="modal-overlay">
    <section className="modal-contenedor">
      <header className="modal-header">
        <div><h2 className="modal-titulo">Nuevo plan de pago</h2></div>
        <button type="button" className="modal-boton-cerrar" aria-label="Cerrar" disabled={guardando} onClick={cerrar}><X size={20} /></button>
      </header>
      <Form className="modal-body" onSubmit={guardar}>
        <fieldset disabled={guardando || cargando} className="pagos-formulario-plan">
          <div className="modal-grid">
            <label className="modal-campo modal-campo-completo">Servicio *
              <Select required name="servicio_id" value={formulario.servicio_id} onChange={cambiar}>
                <option value="">Selecciona un servicio sin plan de pago</option>
                {servicios.map((item) => <option key={item.id} value={item.id}>{item.nombre} · {item.cliente?.nombre} · {moneda.format(Number(item.total || 0))}</option>)}
              </Select>
            </label>
            {servicio && <div className="modal-campo modal-campo-completo"><strong>{servicio.cliente?.nombre}</strong><p>Total {moneda.format(total)}</p></div>}
            <label className="modal-campo">Número de contrato *<input required name="numero_contrato" value={formulario.numero_contrato} onChange={cambiar} /></label>
            <label className="modal-campo">Abonos planeados *<input required type="number" min="1" step="1" name="numero_abonos" value={formulario.numero_abonos} onChange={cambiar} /></label>
            <label className="modal-campo">Frecuencia<Select name="frecuencia_pago" value={formulario.frecuencia_pago} onChange={cambiar}><option value="semanal">Semanal</option><option value="quincenal">Quincenal</option><option value="mensual">Mensual</option></Select></label>
            <label className="modal-campo">Fecha de inicio<input type="date" name="fecha_inicio" value={formulario.fecha_inicio} onChange={cambiar} /></label>
            <label className="modal-campo">Fecha de vencimiento<input type="date" min={formulario.fecha_inicio || undefined} name="fecha_finalizacion" value={formulario.fecha_finalizacion} onChange={cambiar} /></label>
            <label className="modal-campo modal-campo-completo">Observaciones<textarea name="observaciones" value={formulario.observaciones} onChange={cambiar} /></label>
          </div>
        </fieldset>
        {cargando && <p role="status">Cargando servicios…</p>}
        {!cargando && servicios.length === 0 && !error && <p role="status">No hay servicios disponibles sin plan de pago. Puedes añadirlos desde Clientes y Servicios.</p>}
        {error && <p className="modal-error" role="alert">{error}</p>}
        <footer className="modal-footer">
          <button type="button" className="modal-boton modal-boton-cancelar" disabled={guardando} onClick={cerrar}>Cancelar</button>
          <button type="submit" className="modal-boton modal-boton-guardar" disabled={guardando || cargando || !servicio}><Save size={18} />{guardando ? 'Guardando…' : 'Crear plan'}</button>
        </footer>
      </Form>
    </section>
  </ModalShell>;
}
