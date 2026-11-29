import { useState, useEffect, useCallback } from 'react';

const DENSITY_STORAGE_KEY = 'travelops_table_density';
const DENSITY_EVENT = 'travelops-density-change';

export function readStoredDensity() {
  try {
    return localStorage.getItem(DENSITY_STORAGE_KEY) === 'compact' ? 'compact' : 'comfortable';
  } catch {
    return 'comfortable';
  }
}

export function applyDensityToDom(density) {
  if (typeof document === 'undefined') return;
  if (density === 'compact') {
    document.documentElement.setAttribute('data-density', 'compact');
  } else {
    document.documentElement.removeAttribute('data-density');
  }
}

/**
 * Shared table density preference ('comfortable' | 'compact') synced globally via <html> data-density
 * and across mounted components.
 */
export function useTableDensity() {
  const [density, setDensityState] = useState(readStoredDensity);

  useEffect(() => {
    applyDensityToDom(density);
    const onExternalChange = (e) => {
      const next = e.detail === 'compact' ? 'compact' : 'comfortable';
      setDensityState(next);
      applyDensityToDom(next);
    };
    window.addEventListener(DENSITY_EVENT, onExternalChange);
    return () => window.removeEventListener(DENSITY_EVENT, onExternalChange);
  }, [density]);

  const setDensity = useCallback((nextMode) => {
    const clean = nextMode === 'compact' ? 'compact' : 'comfortable';
    setDensityState(clean);
    applyDensityToDom(clean);
    try {
      localStorage.setItem(DENSITY_STORAGE_KEY, clean);
    } catch {
      // ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent(DENSITY_EVENT, { detail: clean }));
  }, []);

  const toggleDensity = useCallback(() => {
    setDensity(readStoredDensity() === 'compact' ? 'comfortable' : 'compact');
  }, [setDensity]);

  return {
    density,
    isCompact: density === 'compact',
    setDensity,
    toggleDensity
  };
}
