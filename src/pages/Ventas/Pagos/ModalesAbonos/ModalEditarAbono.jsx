import { useEffect, useState } from 'react';
import axios from 'axios';
import { Save, X } from 'lucide-react';
import ModalShell from '../../../../components/ui/ModalShell';
import Form from '../../../../components/ui/Form';
import Select from '../../../../components/ui/Select';
import { API_CONFIG } from '../../../../config/api';
import './ModalEditarAbono.css';

const fechaInput = (value) => /^\d{4}-\d{2}-\d{2}/.test(String(value || '')) ? String(value).slice(0, 10) : '';

export default function ModalEditarAbono({ abierto, onCerrar, onGuardar, pagoSeleccionado }) {
  const [formulario, setFormulario] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!abierto || !pagoSeleccionado) return;
    setFormulario({
      numero_abonos: pagoSeleccionado.planPago?.abonosPlaneados || 1,
      metodo_pago: pagoSeleccionado.metodoPago || '',
      frecuencia_pago: pagoSeleccionado.frecuenciaPago || 'mensual',
      fecha_inicio: fechaInput(pagoSeleccionado.fechaInicio),
      fecha_finalizacion: fechaInput(pagoSeleccionado.fechaFinalizacion || pagoSeleccionado.proximoVencimiento),
      observaciones: pagoSeleccionado.observaciones || '',
    });
    setError('');
  }, [abierto, pagoSeleccionado]);

  const cambiar = (event) => {
    const { name, value } = event.target;
    setFormulario((actual) => ({ ...actual, [name]: value }));
  };
  const cerrar = () => { if (!guardando) onCerrar(); };
  const guardar = async (event) => {
    event.preventDefault();
    if (guardando) return;
    setGuardando(true);
    setError('');
    try {
      await axios.put(`${API_CONFIG.BASE_URL}/pagos/${pagoSeleccionado.id}`, {
        ...formulario,
        numero_abonos: Number(formulario.numero_abonos),
        metodo_pago: formulario.metodo_pago || null,
        fecha_inicio: formulario.fecha_inicio || null,
        fecha_finalizacion: formulario.fecha_finalizacion || null,
        observaciones: formulario.observaciones || null,
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      await onGuardar?.();
      onCerrar();
    } catch (cause) {
      setError(Object.values(cause.response?.data?.errors || {}).flat().join(' ') || cause.response?.data?.message || cause.response?.data?.error || 'No se pudo actualizar el plan de pago.');
    } finally {
      setGuardando(false);
    }
  };

  if (!abierto || !pagoSeleccionado || !formulario) return null;
  return <ModalShell owner="ventas-pagos-modalesabonos-modaleditarabono" className="modal-editar-abono-overlay">
    <section className="modal-editar-abono-contenedor">
      <header className="modal-editar-abono-header">
        <div><h2 className="modal-editar-abono-titulo">Editar plan de pago</h2><p className="modal-editar-abono-subtitulo">{pagoSeleccionado.numeroContrato} · {pagoSeleccionado.cliente?.nombre}</p></div>
        <button type="button" className="modal-editar-abono-boton-cerrar" aria-label="Cerrar" onClick={cerrar} disabled={guardando}><X size={20} /></button>
      </header>
      <Form className="modal-editar-abono-contenido" onSubmit={guardar}>
        <fieldset disabled={guardando} className="pagos-formulario-plan">
          <div className="modal-editar-abono-grid">
            <label className="modal-editar-abono-campo">Abonos planeados *<input required type="number" min="1" step="1" name="numero_abonos" value={formulario.numero_abonos} onChange={cambiar} /></label>
            <label className="modal-editar-abono-campo">Frecuencia<Select name="frecuencia_pago" value={formulario.frecuencia_pago} onChange={cambiar}>{!['semanal', 'quincenal', 'mensual'].includes(formulario.frecuencia_pago) && <option value={formulario.frecuencia_pago}>{formulario.frecuencia_pago}</option>}<option value="semanal">Semanal</option><option value="quincenal">Quincenal</option><option value="mensual">Mensual</option></Select></label>
            <label className="modal-editar-abono-campo">Método de pago<input name="metodo_pago" value={formulario.metodo_pago} onChange={cambiar} /></label>
            <label className="modal-editar-abono-campo">Fecha de inicio<input type="date" name="fecha_inicio" value={formulario.fecha_inicio} onChange={cambiar} /></label>
            <label className="modal-editar-abono-campo">Fecha de vencimiento<input type="date" min={formulario.fecha_inicio || undefined} name="fecha_finalizacion" value={formulario.fecha_finalizacion} onChange={cambiar} /></label>
            <label className="modal-editar-abono-campo modal-editar-abono-campo-completo">Observaciones<textarea name="observaciones" value={formulario.observaciones} onChange={cambiar} /></label>
          </div>
        </fieldset>
        {error && <p role="alert" className="modal-editar-abono-mensaje-error">{error}</p>}
        <footer className="modal-editar-abono-footer">
          <button type="button" className="modal-editar-abono-boton modal-editar-abono-boton-cancelar" onClick={cerrar} disabled={guardando}>Cancelar</button>
          <button type="submit" className="modal-editar-abono-boton modal-editar-abono-boton-guardar" disabled={guardando}><Save size={18} />{guardando ? 'Guardando…' : 'Guardar plan'}</button>
        </footer>
      </Form>
    </section>
  </ModalShell>;
}
