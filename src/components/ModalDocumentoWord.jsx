import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, ChevronDown, Download, FileText, LoaderCircle, RefreshCw, X } from 'lucide-react';
import { descargarWordDocumento, obtenerDocumentoWord } from '../utils/wordDocuments';
import './ModalDocumentoWord.css';

export default function ModalDocumentoWord({ recurso, documento, alCerrar }) {
  const esContrato = recurso === 'contratos';
  const [plantilla, setPlantilla] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [cargando, setCargando] = useState(false);
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState('');
  const [errorDescarga, setErrorDescarga] = useState('');
  const [intento, setIntento] = useState(0);
  const modalRef = useRef(null);
  const cerrarRef = useRef(null);
  const tituloId = useId();
  const selectorId = useId();
  const id = documento.id;

  useEffect(() => {
    const focusAnterior = document.activeElement;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cerrarRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') alCerrar();
      if (event.key !== 'Tab') return;
      const elementos = [...modalRef.current.querySelectorAll('button:not(:disabled), select:not(:disabled), iframe')];
      const primero = elementos[0];
      const ultimo = elementos.at(-1);
      if (event.shiftKey && document.activeElement === primero) { event.preventDefault(); ultimo?.focus(); }
      else if (!event.shiftKey && document.activeElement === ultimo) { event.preventDefault(); primero?.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener('keydown', onKeyDown);
      focusAnterior?.focus();
    };
  }, [alCerrar]);

  useEffect(() => {
    if (esContrato && !plantilla) return;
    const controller = new AbortController();
    let url;
    const generar = async () => {
      setCargando(true);
      setError('');
      setPdfUrl('');
      try {
        const blob = await obtenerDocumentoWord(recurso, id, esContrato ? plantilla : undefined, { preview: true, signal: controller.signal });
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

  return createPortal(
    <div className="documento-word-overlay" onClick={alCerrar}>
      <section className="documento-word-modal" ref={modalRef} role="dialog" aria-modal="true" aria-labelledby={tituloId} onClick={(event) => event.stopPropagation()}>
        <header className="documento-word-header">
          <div>
            <h2 id={tituloId}><FileText size={23} aria-hidden="true" /> Previsualización de {esContrato ? 'contrato' : 'confirmación de servicios'}</h2>
            <p>{esContrato ? documento.nombre_cliente : `Folio: ${documento.folio} · ${documento.nombreCliente || ''}`}</p>
          </div>
          <div className="documento-word-acciones">
            <button type="button" className="documento-word-descargar" disabled={(esContrato && !plantilla) || descargando} onClick={descargar}>
              {descargando ? <LoaderCircle className="documento-word-spinner" size={18} /> : <Download size={18} />} {descargando ? 'Descargando…' : 'Descargar Word'}
            </button>
            <button type="button" className="documento-word-cerrar" ref={cerrarRef} onClick={alCerrar} aria-label="Cerrar previsualización"><X size={22} /></button>
          </div>
        </header>
        {esContrato && <div className="documento-word-toolbar">
          <label htmlFor={selectorId}>Tipo de contrato</label>
          <div className="documento-word-select-wrap">
            <select id={selectorId} className="documento-word-select" value={plantilla} disabled={descargando} onChange={(event) => { setPdfUrl(''); setError(''); setErrorDescarga(''); setPlantilla(event.target.value); }}>
              <option value="" disabled>Selecciona el tipo de contrato</option>
              <option value="transporte">Servicio de transporte</option>
              <option value="paquetes">Paquete turístico con confirmación de servicios</option>
            </select>
            <ChevronDown size={18} aria-hidden="true" />
          </div>
        </div>}
        {errorDescarga && <p className="documento-word-error-descarga" role="alert">{errorDescarga}</p>}
        <div className="documento-word-contenido" aria-busy={cargando}>
          {esContrato && !plantilla ? <div className="documento-word-estado"><FileText size={48} /><p>Selecciona el tipo de contrato para ver el documento.</p></div>
            : cargando ? <div className="documento-word-estado" role="status"><LoaderCircle size={36} className="documento-word-spinner" /><p>Preparando previsualización… La primera generación puede tardar unos segundos.</p></div>
              : error ? <div className="documento-word-estado" role="alert"><AlertCircle size={40} /><p>{error}</p><button type="button" className="documento-word-reintentar" onClick={() => setIntento((value) => value + 1)}><RefreshCw size={17} /> Reintentar</button></div>
                : pdfUrl ? <iframe key={pdfUrl} src={pdfUrl} title="Previsualización del documento Word" className="documento-word-iframe" /> : null}
        </div>
      </section>
    </div>, document.body,
  );
}
