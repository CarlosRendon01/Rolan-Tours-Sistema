import ModalShell from "../../../../components/ui/ModalShell.jsx";

import { X, Download } from "lucide-react";
import "./ModalVisualizarPDF.css";

const ModalVisualizarPDF = ({
  estaAbierto,
  pdfUrl,
  recibo,
  alCerrar,
  alDescargar,
}) => {
  if (!estaAbierto) return null;

  return (
    <ModalShell owner="ventas-pagos-modales-modalvisualizarpdf" className="modal-visualizar-pdf-overlay" onClick={alCerrar}>
      <div
        className="modal-visualizar-pdf-contenedor"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-visualizar-pdf-encabezado">
          <div>
            <h2 className="modal-visualizar-pdf-titulo">
              Previsualización de recibo de pago
            </h2>
            <p className="modal-visualizar-pdf-subtitulo">
              N° Recibo: {recibo?.numeroRecibo}
            </p>
          </div>
          <div className="modal-visualizar-pdf-botones-header">
            <button
              onClick={alDescargar}
              className="modal-visualizar-pdf-boton-descargar"
              title="Descargar PDF"
            >
              <Download size={18} />
              Descargar
            </button>
            <button
              onClick={alCerrar}
              className="modal-visualizar-pdf-boton-cerrar"
              title="Cerrar"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-visualizar-pdf-contenido">
          {pdfUrl ? (
            <iframe
              src={pdfUrl}
              className="modal-visualizar-pdf-iframe"
              title="Previsualización PDF"
            />
          ) : (
            <div className="modal-visualizar-pdf-cargando">
              <div className="spinner"></div>
              <p>Generando previsualización...</p>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};

export default ModalVisualizarPDF;
