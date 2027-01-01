export class DocumentPreviewError extends Error {}

function aborted() { return new DOMException('Solicitud cancelada', 'AbortError'); }

export function esperarConCancelacion(milliseconds, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(aborted()); return; }
    const cancelar = () => { clearTimeout(timer); signal?.removeEventListener('abort', cancelar); reject(aborted()); };
    const timer = setTimeout(() => { signal?.removeEventListener('abort', cancelar); resolve(); }, milliseconds);
    signal?.addEventListener('abort', cancelar, { once:true });
  });
}

/** Poll only pending work; PDF responses and server errors stop the loop. */
export async function esperarPDF(solicitar, { signal, onStatus, esperar = esperarConCancelacion, now = Date.now, maxWaitMs = 180000 } = {}) {
  const started = now();
  let primera = true;
  for (;;) {
    if (signal?.aborted) throw aborted();
    const response = await solicitar(primera);
    primera = false;
    if (signal?.aborted) throw aborted();
    if (response.status !== 202) return response.data;
    let state;
    try { state = response.data instanceof Blob ? JSON.parse(await response.data.text()) : response.data; }
    catch { throw new DocumentPreviewError('No se pudo consultar el estado del documento.'); }
    if (!['pending', 'processing'].includes(state?.status)) throw new DocumentPreviewError(state?.message || 'No se pudo preparar la vista previa.');
    onStatus?.(state.message || 'Preparando documento…');
    const remaining = maxWaitMs - (now() - started);
    if (remaining <= 0) throw new DocumentPreviewError('La vista previa sigue en preparación. Intenta nuevamente en unos momentos.');
    const seconds = Number(state.retry_after ?? response.headers?.['retry-after'] ?? 2);
    const interval = Number.isFinite(seconds) ? Math.min(5, Math.max(1, seconds)) * 1000 : 2000;
    await esperar(Math.min(interval, remaining), signal);
    if (now() - started >= maxWaitMs) throw new DocumentPreviewError('La vista previa sigue en preparación. Intenta nuevamente en unos momentos.');
  }
}
