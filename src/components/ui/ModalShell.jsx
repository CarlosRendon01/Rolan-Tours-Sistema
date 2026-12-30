import { Children, cloneElement, isValidElement, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

const openDialogs = [];
let previousOverflow;
const focusable = 'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

/** Common modal behavior: portal, scrolling, focus, Escape and nested-dialog ordering. */
export default function ModalShell({ children, className = '', owner, dialogWidth, role, 'aria-label': ariaLabel, 'aria-labelledby': labelledBy, 'aria-describedby': describedBy, ...props }) {
  const overlayRef = useRef(null);
  const titleId = useId();
  const identity = useRef(Symbol('dialog'));
  useEffect(() => {
    const overlay = overlayRef.current;
    const panel = overlay.querySelector('.ui-modal-panel');
    if (!panel) return;
    const previousFocus = document.activeElement;
    const token = identity.current;
    if (!openDialogs.length) { previousOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; }
    openDialogs.push(token);
    overlay.style.zIndex = String(10000 + openDialogs.length * 10);
    const title = panel.querySelector('h1,h2,h3');
    if (!panel.hasAttribute('aria-labelledby') && title) { if (!title.id) title.id = titleId; panel.setAttribute('aria-labelledby', title.id); }
    if (!panel.contains(document.activeElement)) {
      const initial = panel.querySelector('[autofocus]') || panel.querySelector(focusable) || panel;
      initial.focus();
    }
    const keydown = (event) => {
      if (openDialogs.at(-1) !== token || document.querySelector('.swal2-container')) return;
      if (event.key === 'Escape') {
        const close = [...panel.querySelectorAll('button')].find((button) => /cerrar|close|cancelar/i.test(`${button.getAttribute('aria-label') || ''} ${button.title || ''} ${button.className} ${button.textContent}`));
        if (close && !close.disabled) { event.preventDefault(); event.stopImmediatePropagation(); close.click(); }
      }
      if (event.key === 'Tab') {
        const controls = [...panel.querySelectorAll(focusable)].filter((element) => element.getClientRects().length > 0);
        if (!controls.length) { event.preventDefault(); panel.focus(); return; }
        if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1).focus(); }
        else if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0].focus(); }
      }
    };
    document.addEventListener('keydown', keydown, true);
    return () => {
      document.removeEventListener('keydown', keydown, true);
      const index = openDialogs.indexOf(token);
      if (index >= 0) openDialogs.splice(index, 1);
      if (!openDialogs.length) document.body.style.overflow = previousOverflow;
      else document.body.style.overflow = 'hidden';
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [titleId]);
  let foundPanel = false;
  const content = Children.map(children, (child) => {
    if (!isValidElement(child) || foundPanel) return child;
    foundPanel = true;
    return cloneElement(child, { className: `${child.props.className || ''} ui-modal-panel`, role: child.props.role || role || 'dialog', 'aria-label':child.props['aria-label'] || ariaLabel, 'aria-labelledby':child.props['aria-labelledby'] || labelledBy, 'aria-describedby':child.props['aria-describedby'] || describedBy, 'aria-modal': true, tabIndex: child.props.tabIndex ?? -1 });
  });
  return createPortal(<div data-ui-component={owner} className="ui-modal-scope" style={{ '--ui-dialog-width': /modal(?:eliminar|restaurar|reactivar)/.test(owner || '') ? '560px' : `${dialogWidth || 960}px` }}><div {...props} ref={overlayRef} className={`${className} ui-modal-overlay`}>{content}</div></div>, document.body);
}
