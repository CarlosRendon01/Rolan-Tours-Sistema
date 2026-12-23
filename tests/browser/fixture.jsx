/* Dev-only visual fixture: every API call is intercepted; writes are rejected. */
import { createRoot } from 'react-dom/client';
import axios from 'axios';
import Swal from 'sweetalert2';
import '../../src/config/axiosConfig';
import App from '../../src/App';
import '../../src/index.css';
import 'sweetalert2/dist/sweetalert2.min.css';

if (!import.meta.env.DEV || location.port !== '5174') throw new Error('Usa pnpm test:ui en el puerto aislado 5174.');
const permissions = [
 'dashboard.ver','ventas.clientes.ver','ventas.clientes.editar','ventas.clientes.eliminar','ventas.servicios.ver','ventas.servicios.editar','ventas.servicios.eliminar','ventas.pagos.ver',
 'documentos.contratos.ver','documentos.ordenes.ver','documentos.reservas.ver','operaciones.operadores.ver','operaciones.vehiculos.ver','operaciones.guias.ver','servicios.transporte.ver','servicios.restaurantes.ver','servicios.tours.ver','servicios.hospedaje.ver','mantenimiento.ver','administracion.roles.ver','administracion.usuarios.ver',
 ...['administracion.usuarios','administracion.roles','ventas.clientes','ventas.pagos','documentos.reservas','documentos.contratos','documentos.ordenes','operaciones.operadores','operaciones.guias','operaciones.coordinadores','operaciones.vehiculos','operaciones.proveedores','servicios.transporte','servicios.tours','servicios.restaurantes','servicios.hospedaje'].flatMap(m=>['crear','editar','eliminar','ver'].map(a=>`${m}.${a}`))
];
const lead = { id:21,nombre:'Recorrido cultural por Oaxaca y sus comunidades',pipeline_id:1,pipeline_nombre:'Transporte',etapa_id:11,etapa_nombre:'Contactado',estado_lead:'contactado',precio:12500,custom_fields_values:[] };
const client = { id:12,nombre:'Cliente de prueba con varios leads y nombre completo',telefono:'951 123 4567',email:'prueba@example.test',correo:'prueba@example.test',activo:true,canal_contacto:'Recomendación',direccion:'Domicilio de prueba',leads:[lead,{...lead,id:22,nombre:'Segundo lead para comprobar filas combinadas'}],custom_fields_values:[] };
const provider = {id:1,nombre_razon_social:'Proveedor de transporte de prueba'};
const service = {id:31,nombre:'Conjunto de servicios para visita de grupo a Oaxaca',folio:'SER-0031',descripcion:'Traslado, recorrido y hospedaje con información extensa para comprobar ajuste de textos.',cliente_id:12,lead_id:21,cliente:client,lead,partidas:[{id:1,nombre:'Transporte redondo para grupo',cantidad:2,precio_unitario:2500,total:5000,proveedor_id:1,proveedor:provider,catalogo_tipo:'transporte',catalogo_id:1}],total:5000,pagos:[],ordenes:[],can_delete:true,contrato:null,reserva:null};
const user = {id:1,nombre:'Usuario de prueba',apellido_paterno:'Validación',correo:'prueba@example.test',estado:'activo',activo:true,roles:['admin'],permisos:permissions};
const pipeline = {id:1,name:'Transporte',_embedded:{statuses:[{id:11,name:'Contactado'},{id:12,name:'Propuesta'}]}};
localStorage.setItem('rol','admin');localStorage.setItem('token','visual-fixture-only');localStorage.setItem('user',JSON.stringify(user));localStorage.setItem('permisos',JSON.stringify(permissions));localStorage.setItem('modoOscuro','false');
window.Swal=Swal;
axios.defaults.adapter=async config=>{
 if((config.method||'get').toLowerCase()!=='get')throw new Error('Las escrituras están bloqueadas en la revisión visual.');
 const url=new URL(config.url,'http://localhost:8000'),path=url.pathname.replace(/^\/api\/?/,'');let data=[];
 if(path==='leads/pipelines-config')data={pipelines:[{pipeline_id:1,nombre:'Transporte'},{pipeline_id:2,nombre:'Tours'},{pipeline_id:3,nombre:'Trace Viajes'},{pipeline_id:4,nombre:'Relaciones Públicas'}]};
 else if(path==='clientes'||path==='clientes/clientes-por-filtro')data={clientes:[client]};
 else if(path==='clientes/12')data=client;
 else if(path==='servicios')data=[service];
 else if(path==='servicios/catalogo')data=[{key:'transporte:1',catalogo_tipo:'transporte',catalogo_id:1,proveedor_id:1,proveedor:provider.nombre_razon_social,tipo:'Transporte',nombre:'Transporte redondo para grupo',descripcion:'Servicio de prueba con descripción extensa.',precio_unitario:2500,moneda:'MXN'}];
 else if(/^leads\/\d+\/kommo$/.test(path))data={lead:{id:21,name:lead.nombre,price:12500,pipeline_id:1,status_id:11,custom_fields_values:[],local_version:1},contact:{id:12,name:client.nombre,custom_fields_values:[],local_version:1},pipelines:[pipeline],fields:[{id:1,name:'Descripción detallada',type:'textarea',required_stages:[]},{id:2,name:'Versión de campañas',type:'text',required_stages:[{pipeline_id:1,status_id:12}]}],contact_fields:[]};
 else if(path==='users')data=[user];
 else if(path==='roles')data=[{id:1,nombre:'admin',name:'admin',permisos:permissions}];
 else if(path.includes('campos')||path.includes('custom-fields'))data={fields:[],pipelines:[pipeline]};
 else {data=[];data.data=[];data.notificaciones=[];data.estadisticas={};}
 await new Promise(resolve=>setTimeout(resolve,20));
 return {data,status:200,statusText:'OK',headers:{},config};
};
const routes=[['Clientes','/clientes'],['Servicios','/servicios-clientes'],['Usuarios','/usuarios'],['Roles','/roles'],['Pagos','/pagos'],['Reservas','/reservas'],['Contratos','/contratos'],['Órdenes','/orden-servicio'],['Operadores','/operadores'],['Guías','/guias'],['Coordinadores','/coordinadores'],['Vehículos','/vehiculos'],['Proveedores','/proveedores'],['Transporte','/transporte'],['Tours','/tours'],['Restaurantes','/restaurantes'],['Hospedaje','/hospedaje'],['Mantenimiento','/mantenimiento-vehiculos'],['Dashboard','/'],['Viajes','/viajes']];
history.replaceState(null,'','/clientes');
createRoot(document.getElementById('root')).render(<><App/><nav aria-label="Revisión visual" className="validation-nav">{routes.map(([name,url])=><a key={url} href={url} onClick={event=>{event.preventDefault();history.pushState(null,'',url);window.dispatchEvent(new PopStateEvent('popstate'));}}>{name}</a>)}</nav><style>{`.validation-nav{position:fixed;bottom:0;left:0;right:0;z-index:9000;background:#fff;display:flex;gap:12px;padding:8px;overflow:auto;white-space:nowrap;font:12px sans-serif}.validation-nav a{color:#1e40af}body:has(.ui-modal-panel) .validation-nav{display:none}`}</style></>);
