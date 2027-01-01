import axios from 'axios';
import { API_CONFIG } from '../config/api';
import { esperarPDF } from './documentPreviewPolling';

/** Request the filled Word, or its PDF preview, from the same template and local data. */
export async function obtenerDocumentoWord(recurso, id, plantilla, { preview = false, signal, retry = false, onStatus } = {}) {
  if (!['contratos', 'reservas'].includes(recurso)) throw new Error('Documento no válido.');
  const solicitar = async (primera) => {
   try {
    return await axios.get(`${API_CONFIG.BASE_URL}/${recurso}/${id}/word`, {
      params: { ...(plantilla ? { tipo: plantilla } : {}), ...(preview ? { preview: 1 } : {}), ...(preview && retry && primera ? { retry:1 } : {}) },
      signal,
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      responseType: 'blob',
      ...(preview ? { timeout:20000 } : {}),
    });
   } catch (error) {
    if (axios.isCancel(error) || signal?.aborted) throw error;
    const data = error.response?.data;
    if (data instanceof Blob) {
      const body = await data.text();
      try {
        const details = JSON.parse(body);
        throw new Error(details.message || details.error || 'No se pudo generar el Word.');
      } catch (parseError) {
        if (!(parseError instanceof SyntaxError)) throw parseError;
      }
    }
    throw new Error('No se pudo descargar el Word. Comprueba la conexión con la API.');
   }
  };
  return preview ? esperarPDF(solicitar, { signal, onStatus }) : (await solicitar(true)).data;
}

export async function descargarWordDocumento(recurso, id, plantilla) {
  const blob = await obtenerDocumentoWord(recurso, id, plantilla);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = recurso === 'reservas' ? `Confirmacion_Servicios_${id}.docx` : `Contrato_${plantilla}_${id}.docx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser time to start the download before releasing the Blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
