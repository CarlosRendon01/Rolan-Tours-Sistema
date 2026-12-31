import { useState, useEffect } from 'react';
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import { useResponsive } from "../../../utils/useResponsive";
import useApplicationTheme from '../../../hooks/useApplicationTheme';
import "./PrincipalComponente.css";
import "../../../styles/ApplicationTheme.css";

const PrincipalComponente = ({ children }) => {
  const [sidebarAbierto, setSidebarAbierto] = useState(false);
  const [sidebarHoverExpandido, setSidebarHoverExpandido] = useState(false);
  const { modoOscuro, preferencia, alternarModoOscuro, usarTemaSistema } = useApplicationTheme();
  const responsive = useResponsive();
  const menuSuperpuesto = responsive.ancho <= 1024;

  useEffect(() => {
    setSidebarAbierto(false);
  }, [menuSuperpuesto]);

  useEffect(() => {
    const detectarHoverSidebar = () => {
      const sidebar = document.querySelector('.sidebar');
      if (sidebar) {
        const tieneHoverExpandido = sidebar.classList.contains('hover-expandido');
        setSidebarHoverExpandido(tieneHoverExpandido);
      }
    };

    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
      const observer = new MutationObserver(detectarHoverSidebar);
      observer.observe(sidebar, {
        attributes: true,
        attributeFilter: ['class']
      });

      return () => {
        observer.disconnect();
      };
    }
  }, []);

  const cerrarSidebar = (event) => {
    if ((responsive.ancho <= 1024) &&
      !event.target.closest('.sidebar') &&
      !event.target.closest('.btn-hamburguesa')) {
      setSidebarAbierto(false);
    }
  };

  const determinarClaseContenido = () => {
    if (responsive.ancho <= 1024) {
      return "ancho-completo";
    }

    if (sidebarHoverExpandido) {
      return "sidebar-hover-expandido";
    }

    return sidebarAbierto ? "con-sidebar" : "ancho-completo";
  };

  return (
    <div className={`principal-componente ${modoOscuro ? 'modo-oscuro' : ''}`}>
      <Sidebar
        estaAbierto={sidebarAbierto}
        setEstaAbierto={setSidebarAbierto}
        modoOscuro={modoOscuro}
        alternarModoOscuro={alternarModoOscuro}
        temaAutomatico={preferencia === 'sistema'}
        usarTemaSistema={usarTemaSistema}
      />

      <Navbar
        sidebarAbierto={sidebarAbierto}
        setSidebarAbierto={setSidebarAbierto}
        responsive={responsive}
      />

      <div
        className={`contenido-principal ${determinarClaseContenido()}`}
        onClick={cerrarSidebar}
      >
        <main className="contenido-pagina">
          {children}
        </main>
      </div>
    </div>
  );
};

export default PrincipalComponente;
