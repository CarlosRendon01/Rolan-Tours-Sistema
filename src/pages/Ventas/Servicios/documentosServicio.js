export const documentosServicio = {
  contrato: { recurso: 'contratos', nombre: 'Contrato', permiso: 'documentos.contratos' },
  reserva: { recurso: 'reservas', nombre: 'Reserva', permiso: 'documentos.reservas' },
};

// Send only editable document fields; customer, route and totals belong to the service.
export function datosContrato(documento) {
  const campos = ['representante_empresa', 'domicilio', 'tipo_pasaje', 'otro_tipo_pasaje_especificacion',
    'n_unidades_contratadas', 'anticipo', 'fecha_liquidacion', 'otro_costo_especificacion',
    'aire_acondicionado', 'asientos_reclinables'];
  const datos = Object.fromEntries(campos.filter((campo) => documento[campo] !== undefined)
    .map((campo) => [campo, documento[campo] === '' ? null : documento[campo]]));
  datos.costos_cubiertos = Array.isArray(documento.costos_cubiertos)
    ? documento.costos_cubiertos : String(documento.costos_cubiertos || '').split(',').map((item) => item.trim()).filter(Boolean);
  return datos;
}

export function datosReserva(documento) {
  const datos = new FormData();
  datos.append('_method', 'PUT');
  const campos = { folio:'folio', fechaReserva:'fecha_reserva', numHabitantes:'num_habitantes',
    servicio:'servicio', incluye:'incluye', noIncluye:'no_incluye', formaPago:'forma_pago', pagado:'pagado' };
  for (const [campo, destino] of Object.entries(campos)) {
    const valor = documento[destino] !== undefined ? documento[destino] : documento[campo];
    if (valor !== undefined && valor !== null) datos.append(destino, valor);
  }
  // A URL for the existing image is not an uploaded file.
  if (documento.fotoTransferencia instanceof Blob) datos.append('foto_transferencia', documento.fotoTransferencia);
  return datos;
}
