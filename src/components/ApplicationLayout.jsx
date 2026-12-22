import { Outlet } from 'react-router-dom';
import PrincipalComponente from '../pages/Generales/Componentes/PrincipalComponente';
import RenderProfiler from './ui/RenderProfiler';

/** Keep navigation, theme and notification polling mounted across module changes. */
export default function ApplicationLayout() {
  return <RenderProfiler id="application"><PrincipalComponente><RenderProfiler id="module"><Outlet /></RenderProfiler></PrincipalComponente></RenderProfiler>;
}
