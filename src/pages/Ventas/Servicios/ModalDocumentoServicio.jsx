import { useEffect, useState } from 'react';
import axios from 'axios';
import { lazyDialog } from '../../../components/ui/lazyDialog';
import ModalShell from '../../../components/ui/ModalShell';
import { API_CONFIG } from '../../../config/api';
import { datosContrato, datosReserva, documentosServicio } from './documentosServicio';

const VerContrato = lazyDialog(() => import('../../Documentos/Contratos/Modales/ModalVerContrato'));
const EditarContrato = lazyDialog(() => import('../../Documentos/Contratos/Modales/ModalEditarContrato'));
const VerReserva = lazyDialog(() => import('../../Documentos/Reservas/ModalesReservas/ModalVerReserva'));
const EditarReserva = lazyDialog(() => import('../../Documentos/Reservas/ModalesReservas/ModalEditarReserva'));
const DocumentoWord = lazyDialog(() => import('../../../components/ModalDocumentoWord'));

export default function ModalDocumentoServicio({ tipo, id, accion, documentoInicial, onCerrar, onActualizar }) {
  const [documento, setDocumento] = useState(null);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);
  const { recurso, nombre } = documentosServicio[tipo];
  const previewDirecto = accion === 'word' && Boolean(documentoInicial);
  const url = `${API_CONFIG.BASE_URL}/${recurso}/${id}`;
  const headers = { Authorization: `Bearer ${localStorage.getItem('token')}`, Accept:'application/json' };
  useEffect(() => {
    if (previewDirecto) return;
    const controller = new AbortController();
    setDocumento(null);
    setError('');
    axios.get(url, { signal:controller.signal, headers:{ Authorization:`Bearer ${localStorage.getItem('token')}`, Accept:'application/json' } })
      .then(({ data }) => setDocumento(data.data || data))
      .catch((cause) => { if (!axios.isCancel(cause)) setError(cause.response?.data?.error || `No se pudo cargar el documento. Intenta nuevamente.`); });
    return () => controller.abort();
  }, [url, intento, previewDirecto]);

  const guardar = async (datos) => {
    if (tipo === 'contrato') await axios.put(url, datosContrato(datos), { headers });
    else await axios.post(url, datosReserva(datos), { headers });
    await onActualizar();
  };
  if (previewDirecto) return <DocumentoWord recurso={recurso} documento={documentoInicial} alCerrar={onCerrar} />;
  if (!documento) return <ModalShell owner="ventas-servicios-documento"><section className="servicio-documento-carga">
    <h2>{nombre}</h2><p role={error ? 'alert' : 'status'}>{error || 'Cargando documento…'}</p>
    {error && <button type="button" className="ui-primary-button" onClick={() => setIntento((value) => value + 1)}>Reintentar</button>}
    <button type="button" onClick={onCerrar}>Cerrar</button>
  </section></ModalShell>;
  if (accion === 'word') return <DocumentoWord recurso={recurso} documento={documento} alCerrar={onCerrar} />;
  if (tipo === 'contrato') return accion === 'editar'
    ? <EditarContrato estaAbierto contrato={documento} alCerrar={onCerrar} alGuardar={guardar} />
    : <VerContrato estaAbierto contrato={documento} alCerrar={onCerrar} />;
  return accion === 'editar'
    ? <EditarReserva estaAbierto reserva={documento} onCerrar={onCerrar} onGuardar={guardar} />
    : <VerReserva estaAbierto reserva={documento} onCerrar={onCerrar} />;
}
