import { useState, lazy, Suspense } from 'react';
const TablaAbonos = lazy(() => import('./PARF/TablaAbonos'));
const TablaRecibos = lazy(() => import('./PARF/TablaRecibos'));
const TablaFacturas = lazy(() => import('./PARF/TablaFacturas'));
const GestionPagos = lazy(() => import('./PARF/GestionPagos'));
import './TablaPagos.css';
import ModuleLoading from '../../../components/ui/ModuleLoading';

const TablaPagos = () => {
  const [vistaActual, setVistaActual] = useState('pagos');

  const manejarCambioVista = (evento) => {
    setVistaActual(evento.target.value);
  };

  const renderVistaActual = () => {
    const propsCompartidas = {
      vistaActual,
      onCambiarVista: manejarCambioVista
    };

    switch (vistaActual) {
      case 'pagos':
        return <GestionPagos {...propsCompartidas} />;
      case 'abonos':
        return <TablaAbonos {...propsCompartidas} />;
      case 'recibos':
        return <TablaRecibos {...propsCompartidas} />;
      case 'facturas':
        return <TablaFacturas {...propsCompartidas} />;
      default:
        return <GestionPagos {...propsCompartidas} />;
    }
  };

  return (
    <div className="pagos-vista-contenedor">
      <Suspense fallback={<ModuleLoading />}>{renderVistaActual()}</Suspense>
    </div>
  );
};

export default TablaPagos;
