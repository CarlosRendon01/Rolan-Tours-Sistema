import Swal from 'sweetalert2';
import '../styles/Dialogos.css';

const base = {
  confirmButtonText: 'Aceptar',
  cancelButtonText: 'Cancelar',
  buttonsStyling: false,
  reverseButtons: true,
  width: '420px',
  customClass: {
    container: 'dialogo-sistema-contenedor',
    popup: 'dialogo-sistema',
    title: 'dialogo-sistema-titulo',
    htmlContainer: 'dialogo-sistema-texto',
    actions: 'dialogo-sistema-acciones',
    confirmButton: 'dialogo-sistema-confirmar',
    cancelButton: 'dialogo-sistema-cancelar',
  },
};

// No reemplazar una confirmación que el usuario todavía está atendiendo.
let pendiente = Promise.resolve();
const mostrar = (options) => {
  const resultado = pendiente.then(() => Swal.fire({ ...base, ...options }));
  pendiente = resultado.catch(() => undefined);
  return resultado;
};

export function mostrarAviso(mensaje, options = {}) {
  const text = String(mensaje ?? '');
  const error = /error|no se pudo|no se puede|hubo un problema|no hay|ocurrió un problema/iu.test(text);
  const success = !error && /correctamente|exitosamente|con éxito|actualizado|creado|restaurado|eliminado|reactivado/iu.test(text);
  return mostrar({
    title: error ? 'Error' : success ? 'Operación completada' : 'Aviso',
    text,
    icon: error ? 'error' : success ? 'success' : 'info',
    ...options,
  });
}

export async function confirmarAccion(mensaje, options = {}) {
  const resultado = await mostrar({
    title: 'Confirmar acción',
    text: String(mensaje ?? ''),
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Continuar',
    focusCancel: true,
    allowOutsideClick: false,
    ...options,
  });
  return resultado.isConfirmed === true;
}
