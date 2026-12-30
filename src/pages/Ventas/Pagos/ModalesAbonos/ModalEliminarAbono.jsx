import Swal from "sweetalert2";
import axios from "axios";
import "./ModalEliminarAbono.css";
import { API_CONFIG } from "../../../../config/api";

const formatearMoneda = (cantidad) => {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(cantidad);
};

/**
 * Modal de confirmación para eliminar un abono
 * @param {Object} pago - Objeto con información del abono a eliminar
 * @param {Function} onConfirmar - Callback cuando se confirma la eliminación
 * @returns {Promise<boolean>} - true si se confirmó la eliminación, false si se canceló
 */
export const modalEliminarPago = async (pago, onConfirmar) => {
  if (!pago?.cliente?.nombre || !pago?.planPago?.montoTotal) {
    await modalError("Información del abono incompleta");
    return false;
  }

  const resultado = await Swal.fire({
    title: "¿Eliminar este abono?",
    html: `
      <div class="eliminar-contenido">
        <p class="eliminar-texto">¿Estás seguro de eliminar el abono de:</p>
        <p class="eliminar-cliente">${pago.cliente.nombre}</p>
        <p class="eliminar-monto">${formatearMoneda(
      pago.planPago.montoTotal
    )}</p>
        
        <p class="eliminar-aviso">El saldo del plan se actualizará. Puedes restaurar el abono desde el historial.</p>
      </div>
    `,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Sí, eliminar",
    cancelButtonText: "Cancelar",
    customClass: {
      popup: "eliminar-popup",
      title: "eliminar-titulo",
      htmlContainer: "eliminar-html",
      confirmButton: "eliminar-boton-confirmar",
      cancelButton: "eliminar-boton-cancelar",
      icon: "eliminar-icono",
      actions: "eliminar-acciones",
    },
    buttonsStyling: false,
    reverseButtons: true,
    focusCancel: true,
    width: "420px",
  });

  if (resultado.isConfirmed) {
    modalCargando("Eliminando abono...");

    const minLoadingTime = 400;
    const startTime = Date.now();

    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${API_CONFIG.BASE_URL}/abonos/${pago.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (onConfirmar) {
        await onConfirmar(pago.id);
      }

      const elapsed = Date.now() - startTime;
      if (elapsed < minLoadingTime) {
        await new Promise((resolve) =>
          setTimeout(resolve, minLoadingTime - elapsed)
        );
      }

      Swal.close();

      await Swal.fire({
        title: "¡Eliminado!",
        html: `
          <div class="eliminar-exito-contenido">
            <p class="eliminar-exito-texto">El abono ha sido eliminado exitosamente</p>
            <p class="eliminar-exito-detalle">Cliente: ${pago.cliente.nombre}</p>
          </div>
        `,
        icon: "success",
        confirmButtonText: "Aceptar",
        customClass: {
          popup: "eliminar-popup",
          title: "eliminar-titulo-exito",
          htmlContainer: "eliminar-html",
          confirmButton: "eliminar-boton-exito",
          icon: "eliminar-icono-exito",
        },
        buttonsStyling: false,
        timer: 3000,
        timerProgressBar: true,
      });

      return true;
    } catch (error) {
      Swal.close();
      await modalError("No se pudo eliminar el abono. Intenta nuevamente.");
      console.error("Error al eliminar abono:", error);
      return false;
    }
  }

  return false;
};

/**
 * Modal de error genérico
 * @param {string} mensaje - Mensaje de error a mostrar
 */
export const modalError = async (
  mensaje = "Ocurrió un error al procesar la solicitud"
) => {
  await Swal.fire({
    title: "Error",
    text: mensaje,
    icon: "error",
    confirmButtonText: "Aceptar",
    customClass: {
      popup: "eliminar-popup",
      title: "eliminar-titulo-error",
      confirmButton: "eliminar-boton-error",
      icon: "eliminar-icono-error",
    },
    buttonsStyling: false,
  });
};

/**
 * Modal de cargando
 * @param {string} mensaje - Mensaje a mostrar mientras carga
 */
export const modalCargando = (mensaje = "Procesando...") => {
  Swal.fire({
    title: mensaje,
    allowOutsideClick: false,
    allowEscapeKey: false,
    allowEnterKey: false,
    showConfirmButton: false,
    customClass: {
      popup: "eliminar-popup-cargando",
      title: "eliminar-titulo-cargando",
    },
    didOpen: () => {
      Swal.showLoading();
    },
  });
};

export const cerrarModalCargando = () => {
  Swal.close();
};

export default modalEliminarPago;
