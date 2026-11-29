import { useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Syncs discrete tab/filter state with URL query search params so refreshes (F5)
 * or shared deep links restore the active view without polluting URLs with defaults.
 */
export function useUrlParamState(paramKey, defaultValue, overrideValue = undefined) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [pendingOverride, setPendingOverride] = useState(overrideValue);

  const rawParam = searchParams.get(paramKey);
  const currentValue =
    pendingOverride !== undefined && pendingOverride !== null && pendingOverride !== ''
      ? pendingOverride
      : rawParam !== null && rawParam !== ''
        ? rawParam
        : defaultValue;

  const setSyncedValue = useCallback(
    (nextOrUpdater) => {
      setPendingOverride(undefined);
      setSearchParams(
        (currentParams) => {
          const prevParam = currentParams.get(paramKey);
          const prev = prevParam !== null && prevParam !== '' ? prevParam : defaultValue;
          const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
          const updated = new URLSearchParams(currentParams);
          if (next === undefined || next === null || next === '' || next === defaultValue) {
            updated.delete(paramKey);
          } else {
            updated.set(paramKey, String(next));
          }
          return updated;
        },
        { replace: true }
      );
    },
    [paramKey, defaultValue, setSearchParams]
  );

  return [currentValue, setSyncedValue];
}
