import { useEffect, useId, useState } from 'react';
import ModalShell from './ui/ModalShell';
import { AlertCircle, ChevronDown, Download, FileText, LoaderCircle, RefreshCw, X } from 'lucide-react';
import { descargarWordDocumento, obtenerDocumentoWord } from '../utils/wordDocuments';
import './ModalDocumentoWord.css';
import Select from './ui/Select';

export default function ModalDocumentoWord({ recurso, documento, alCerrar }) {
  const esContrato = recurso === 'contratos';
  const [plantilla, setPlantilla] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [cargando, setCargando] = useState(false);
  const [estadoPreparacion, setEstadoPreparacion] = useState('Preparando previsualización…');
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState('');
  const [errorDescarga, setErrorDescarga] = useState('');
  const [intento, setIntento] = useState(0);
  const tituloId = useId();
  const selectorId = useId();
  const id = documento.id;

  useEffect(() => {
    if (esContrato && !plantilla) return;
    const controller = new AbortController();
    let url;
    const generar = async () => {
      setCargando(true);
      setEstadoPreparacion('Preparando previsualización…');
      setError('');
      setPdfUrl('');
      try {
        const blob = await obtenerDocumentoWord(recurso, id, esContrato ? plantilla : undefined, {
          preview:true, signal:controller.signal, retry:intento > 0,
          onStatus:(message) => { if (!controller.signal.aborted) setEstadoPreparacion(message); },
        });
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setPdfUrl(url);
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message || 'No se pudo generar la vista previa.');
      } finally {
        if (!controller.signal.aborted) setCargando(false);
      }
    };
    generar();
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [recurso, id, esContrato, plantilla, intento]);

  const descargar = async () => {
    setDescargando(true);
    setErrorDescarga('');
    try { await descargarWordDocumento(recurso, id, esContrato ? plantilla : undefined); }
    catch (err) { setErrorDescarga(err.message || 'No se pudo descargar el Word.'); }
    finally { setDescargando(false); }
  };

  return (
    <ModalShell owner="documento-word" dialogWidth={1200} className="documento-word-overlay" onClick={alCerrar}>
      <section className="documento-word-modal" role="dialog" aria-modal="true" aria-labelledby={tituloId} onClick={(event) => event.stopPropagation()}>
        <header className="documento-word-header">
          <div>
            <h2 id={tituloId}><FileText size={23} aria-hidden="true" /> Previsualización de {esContrato ? 'contrato' : 'confirmación de servicios'}</h2>
            <p>{esContrato ? documento.nombre_cliente : `Folio: ${documento.folio} · ${documento.nombreCliente || ''}`}</p>
          </div>
          <div className="documento-word-acciones">
            <button type="button" className="documento-word-descargar" disabled={(esContrato && !plantilla) || descargando} onClick={descargar}>
              {descargando ? <LoaderCircle className="documento-word-spinner" size={18} /> : <Download size={18} />} {descargando ? 'Descargando…' : 'Descargar Word'}
            </button>
            <button type="button" className="documento-word-cerrar" onClick={alCerrar} aria-label="Cerrar previsualización"><X size={22} /></button>
          </div>
        </header>
        {esContrato && <div className="documento-word-toolbar">
          <label htmlFor={selectorId}>Tipo de contrato</label>
          <div className="documento-word-select-wrap">
            <Select id={selectorId} className="documento-word-select" value={plantilla} disabled={descargando} onChange={(event) => { setPdfUrl(''); setError(''); setErrorDescarga(''); setPlantilla(event.target.value); }}>
              <option value="" disabled>Selecciona el tipo de contrato</option>
              <option value="transporte">Servicio de transporte</option>
              <option value="paquetes">Paquete turístico con confirmación de servicios</option>
            </Select>
            <ChevronDown size={18} aria-hidden="true" />
          </div>
        </div>}
        {errorDescarga && <p className="documento-word-error-descarga" role="alert">{errorDescarga}</p>}
        <div className="documento-word-contenido" aria-busy={cargando}>
          {esContrato && !plantilla ? <div className="documento-word-estado"><FileText size={48} /><p>Selecciona el tipo de contrato para ver el documento.</p></div>
            : cargando ? <div className="documento-word-estado" role="status"><LoaderCircle size={36} className="documento-word-spinner" /><p>{estadoPreparacion}</p></div>
              : error ? <div className="documento-word-estado" role="alert"><AlertCircle size={40} /><p>{error}</p><button type="button" className="documento-word-reintentar" onClick={() => setIntento((value) => value + 1)}><RefreshCw size={17} /> Reintentar</button></div>
                : pdfUrl ? <iframe key={pdfUrl} src={pdfUrl} title="Previsualización del documento Word" className="documento-word-iframe" /> : null}
        </div>
      </section>
    </ModalShell>
  );
}
