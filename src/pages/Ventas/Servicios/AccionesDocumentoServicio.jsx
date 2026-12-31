import { useState } from 'react';
import { FileSignature, CalendarCheck } from 'lucide-react';
import { lazyDialog } from '../../../components/ui/lazyDialog';
import { documentosServicio } from './documentosServicio';

const ModalDocumentoServicio = lazyDialog(() => import('./ModalDocumentoServicio'));

export default function AccionesDocumentoServicio({ tipo, documento, eliminado, servicio, cliente, permisos, admin, disabled }) {
  const [abierto, setAbierto] = useState(false);
  const { nombre, permiso } = documentosServicio[tipo];
  if (!admin && !permisos.includes(`${permiso}.ver`)) return null;
  const titulo = documento ? `Previsualizar ${nombre.toLowerCase()}`
    : eliminado ? `${nombre} eliminado` : `${nombre} sin generar`;
  const Icono = tipo === 'contrato' ? FileSignature : CalendarCheck;
  return <>
    <button type="button" className="clientes-boton-accion clientes-ver"
      title={titulo} aria-label={`Previsualizar ${nombre.toLowerCase()} de ${servicio}`}
      disabled={disabled || !documento} onClick={() => setAbierto(true)}><Icono size={16}/></button>
    <ModalDocumentoServicio abierto={abierto} tipo={tipo} id={documento?.id} accion="word"
      documentoInicial={documento ? { ...documento, nombre_cliente:cliente, nombreCliente:cliente } : null}
      onCerrar={() => setAbierto(false)}/>
  </>;
}
