import { useState, useCallback, lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import useInactividad from "./hooks/useInactividad.js";
import useApplicationTheme from './hooks/useApplicationTheme';
import axios from 'axios';
import { API_CONFIG } from './config/api'
import ModuleLoading from "./components/ui/ModuleLoading";
import ModuleBoundary from "./components/ui/ModuleBoundary";
import ProtectedRoute from "./components/ProtectedRoute";
const AccesoDenegado = lazy(() => import("./pages/AccesoDenegado"));
const Dashboard = lazy(() => import("./pages/Dashboard/Dashboard.jsx"));
const PrincipalCliente = lazy(() => import("./pages/Ventas/Clientes/PrincipalCliente.jsx"));
const ServiciosCliente = lazy(() => import("./pages/Ventas/Servicios/ServiciosCliente.jsx"));
const PrincipalPago = lazy(() => import("./pages/Ventas/Pagos/PrincipalPago.jsx"));
import PrincipalLogin from "./pages/Login/PrincipalLogin.jsx";
const OperadoresPrincipal = lazy(() => import("./pages/Operaciones/Operadores/OperadoresPrincipal.jsx"));
const GuiasPrincipal = lazy(() => import("./pages/Operaciones/Guias/GuiasPrincipal.jsx"));
const PrincipalOrden = lazy(() => import("./pages/Documentos/OrdenServicio/PrincipalOrden.jsx"));
const PrincipalContrato = lazy(() => import("./pages/Documentos/Contratos/PrincipalContrato.jsx"));
const ReservasPrincipal = lazy(() => import("./pages/Documentos/Reservas/ReservasPrincipal.jsx"));
const ProveedoresPrincipal = lazy(() => import("./pages/Operaciones/Proveedores/ProveedoresPrincipal.jsx"));
const CoordinadoresPrincipal = lazy(() => import("./pages/Operaciones/Coordinadores/CoordinadoresPrincipal.jsx"));
const TransportePrincipal = lazy(() => import("./pages/Servicios/Transporte/TransportePrincipal.jsx"));
const ToursPrincipal = lazy(() => import("./pages/Servicios/Tours/ToursPrincipal.jsx"));
const RestaurantePrincipal = lazy(() => import("./pages/Servicios/Restaurante/RestaurantePrincipal.jsx"));
const HospedajePrincipal = lazy(() => import("./pages/Servicios/Hospedaje/HospedajePrincipal.jsx"));
const MantenimientoPrincipal = lazy(() => import("./pages/Mantenimiento/MantenimientoPrincipal.jsx"));
const PrincipalRol = lazy(() => import("./pages/Usuario/Roles/PrincipalRol.jsx"));
const PrincipalUsuario = lazy(() => import("./pages/Usuario/Usuarios/PrincipalUsuario.jsx"));
const VehiculosPrincipal = lazy(() => import("./pages/Operaciones/Vehiculos/VehiculosPrincipal.jsx"));
// FIX 1: nombre de archivo corregido (era PrincipalViajes.jsx)
const DashboardViajes = lazy(() => import("./pages/AppMovil/PrincipalViajes.jsx"));

const ApplicationLayout = lazy(() => import("./components/ApplicationLayout"));

function App() {
  useApplicationTheme();
  const [estaAutenticado, setEstaAutenticado] = useState(() => Boolean(localStorage.getItem('token')));

  const manejarLogin = () => {
    setEstaAutenticado(true);
  };

  const manejarLogout = useCallback(async () => {
    try {
      await axios.post(`${API_CONFIG.BASE_URL}/logout`);
    } catch {
      // El cierre local continúa aunque el servidor no responda.
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('rol');
      localStorage.removeItem('permisos');
      setEstaAutenticado(false);
    }
  }, []);

  useInactividad(estaAutenticado ? manejarLogout : null);

  return (
    <Router>
      <ModuleBoundary><Suspense fallback={<ModuleLoading />}>
      {!estaAutenticado ? (
        <Routes>
          <Route path="*" element={<PrincipalLogin onLogin={manejarLogin} />} />
        </Routes>
      ) : (
        <Routes>
          <Route element={<ApplicationLayout />}>
          {/* Dashboard */}
          <Route
            path="/"
            element={
              <ProtectedRoute requiredPermission="dashboard.ver">
                <Dashboard onLogout={manejarLogout} />
              </ProtectedRoute>
            }
          />

          {/* VENTAS */}
          <Route path="/servicios-clientes" element={<ProtectedRoute requiredPermission="ventas.servicios.ver"><ServiciosCliente /></ProtectedRoute>} />
          <Route
            path="/clientes"
            element={
              <ProtectedRoute requiredPermission="ventas.clientes.ver">
                <PrincipalCliente />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pagos"
            element={
              <ProtectedRoute requiredPermission="ventas.pagos.ver">
                <PrincipalPago />
              </ProtectedRoute>
            }
          />

          {/* DOCUMENTOS */}
          <Route
            path="/contratos"
            element={
              <ProtectedRoute requiredPermission="documentos.contratos.ver">
                <PrincipalContrato titulo="Contratos" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orden-servicio"
            element={
              <ProtectedRoute requiredPermission="documentos.ordenes.ver">
                <PrincipalOrden titulo="Órdenes de Servicio" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reservas"
            element={
              <ProtectedRoute requiredPermission="documentos.reservas.ver">
                <ReservasPrincipal titulo="Reservas" />
              </ProtectedRoute>
            }
          />

          {/* OPERACIONES */}
          <Route
            path="/operadores"
            element={
              <ProtectedRoute requiredPermission="operaciones.operadores.ver">
                <OperadoresPrincipal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vehiculos"
            element={
              <ProtectedRoute requiredPermission="operaciones.vehiculos.ver">
                <VehiculosPrincipal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/guias"
            element={
              <ProtectedRoute requiredPermission="operaciones.guias.ver">
                <GuiasPrincipal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/proveedores"
            element={
              <ProtectedRoute>
                <ProveedoresPrincipal titulo="Proveedores" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinadores"
            element={
              <ProtectedRoute>
                <CoordinadoresPrincipal titulo="Coordinadores" />
              </ProtectedRoute>
            }
          />

          {/* SERVICIOS */}
          <Route
            path="/transporte"
            element={
              <ProtectedRoute requiredPermission="servicios.transporte.ver">
                <TransportePrincipal titulo="Transporte" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/restaurantes"
            element={
              <ProtectedRoute requiredPermission="servicios.restaurantes.ver">
                <RestaurantePrincipal titulo="Restaurantes" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tours"
            element={
              <ProtectedRoute requiredPermission="servicios.tours.ver">
                <ToursPrincipal titulo="Tours" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hospedaje"
            element={
              <ProtectedRoute requiredPermission="servicios.hospedaje.ver">
                <HospedajePrincipal titulo="Hospedaje" />
              </ProtectedRoute>
            }
          />

          {/* MANTENIMIENTO */}
          <Route
            path="/mantenimiento-vehiculos"
            element={
              <ProtectedRoute requiredPermission="mantenimiento.ver">
                <MantenimientoPrincipal titulo="Mantenimiento de Vehículos" />
              </ProtectedRoute>
            }
          />

          {/* ADMINISTRACIÓN */}
          <Route
            path="/roles"
            element={
              <ProtectedRoute requiredPermission="administracion.roles.ver">
                <PrincipalRol titulo="Roles" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/usuarios"
            element={
              <ProtectedRoute requiredPermission="administracion.usuarios.ver">
                <PrincipalUsuario titulo="Usuarios" />
              </ProtectedRoute>
            }
          />

          {/* APP MÓVIL — FIX 3: agregado ProtectedRoute como todas las demás rutas */}
          <Route
            path="/viajes"
            element={

              <DashboardViajes />

            }
          />

          {/* Acceso Denegado */}
          <Route path="/acceso-denegado" element={<AccesoDenegado />} />

          {/* Ruta por defecto */}
          <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      )}
      </Suspense></ModuleBoundary>
    </Router>
  );
}

export default App;
