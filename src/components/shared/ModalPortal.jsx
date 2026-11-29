import { createPortal } from 'react-dom';

/**
 * Portals overlays directly onto document.body so fixed positioning,
 * uniform full-viewport backdrop blur, and viewport centering are never
 * trapped by parent transform, filter, or overflow stacking contexts.
 */
const ModalPortal = ({ children, target }) => {
  if (typeof document === 'undefined') return children;
  return createPortal(children, target || document.body);
};

export default ModalPortal;
