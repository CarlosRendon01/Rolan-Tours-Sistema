import { Profiler } from 'react';
import { useLocation } from 'react-router-dom';
import { recordRenderMetric } from '../../services/performanceMetrics';

function MeasuredContent({ id, children }) {
  const { pathname } = useLocation();
  return <Profiler id={`${id}:${pathname}`} onRender={recordRenderMetric}>{children}</Profiler>;
}

/** Development measurements; production keeps only the original children. */
export default function RenderProfiler(props) {
  return import.meta.env.DEV ? <MeasuredContent {...props} /> : props.children;
}
