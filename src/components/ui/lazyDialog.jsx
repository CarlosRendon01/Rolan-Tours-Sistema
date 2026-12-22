import { lazy, Suspense } from 'react';
import ModalShell from './ModalShell';

/** Hidden dialogs do not download their code, fetch catalogs or install listeners. */
export function lazyDialog(loader) {
  const Component = lazy(loader);
  return function DeferredDialog(props) {
    for (const flag of ['estaAbierto', 'isOpen', 'abierto', 'show']) {
      if (Object.hasOwn(props, flag) && !props[flag]) return null;
    }
    return <Suspense fallback={<ModalShell><section className="ui-dialog-loading"><p role="status">Abriendo formulario…</p></section></ModalShell>}><Component {...props} /></Suspense>;
  };
}
