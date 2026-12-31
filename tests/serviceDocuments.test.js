import test from 'node:test';
import assert from 'node:assert/strict';
import { datosContrato, datosReserva } from '../src/pages/Ventas/Servicios/documentosServicio.js';

test('la edición de la reserva conserva los campos emitidos por el modal y permite limpiar textos', () => {
  const datos = datosReserva({ folio:12, fecha_reserva:'2026-12-30', num_habitantes:3,
    forma_pago:'efectivo', pagado:'no pagado', incluye:'', no_incluye:'',
    fotoTransferencia:'https://example.test/comprobante.jpg', nombreCliente:'Solo lectura', importe:999 });
  assert.equal(datos.get('_method'), 'PUT');
  assert.equal(datos.get('fecha_reserva'), '2026-12-30');
  assert.equal(datos.get('num_habitantes'), '3');
  assert.equal(datos.get('forma_pago'), 'efectivo');
  assert.equal(datos.get('incluye'), '');
  assert.equal(datos.has('foto_transferencia'), false);
  assert.equal(datos.has('importe'), false);
  assert.equal(datos.has('nombreCliente'), false);
});

test('la reserva envía un comprobante solo cuando hay un archivo nuevo', () => {
  const archivo = new Blob(['comprobante'], { type:'image/png' });
  const datos = datosReserva({ fechaReserva:'2026-12-30', numHabitantes:2, formaPago:'transferencia', fotoTransferencia:archivo });
  assert.equal(datos.get('fecha_reserva'), '2026-12-30');
  assert.equal(datos.get('foto_transferencia').size, archivo.size);
});

test('la edición del contrato guarda domicilio y condiciones sin cambiar el servicio vinculado', () => {
  const datos = datosContrato({ domicilio:'Domicilio actualizado', tipo_pasaje:'Otro', anticipo:0,
    costos_cubiertos:['Seguro'], fecha_liquidacion:'', servicio_id:999, importe_servicio:999, nombre_cliente:'Otro' });
  assert.equal(datos.domicilio, 'Domicilio actualizado');
  assert.equal(datos.anticipo, 0);
  assert.equal(datos.fecha_liquidacion, null);
  assert.deepEqual(datos.costos_cubiertos, ['Seguro']);
  assert.equal(Object.hasOwn(datos, 'servicio_id'), false);
  assert.equal(Object.hasOwn(datos, 'importe_servicio'), false);
  assert.equal(Object.hasOwn(datos, 'nombre_cliente'), false);
});
