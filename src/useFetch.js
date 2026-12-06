import { useCallback, useEffect, useState } from 'react';

// Loads data for a page and tracks loading and error state, so pages don't
// each repeat the same useState/useEffect code.
//
//   const { data, error, loading, reload, setData } = useFetch(() => api.orders(), []);
//
// `load` returns a promise. The request runs again whenever a value in `deps`
// changes, or when `reload()` is called. A response that arrives after a newer
// request has started is ignored, so a slow old answer can't overwrite a new one.
export function useFetch(load, deps) {
  const [state, setState] = useState({ data: undefined, error: '', loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState((prev) => ({ ...prev, error: '', loading: true }));
    load().then(
      (data) => {
        if (current) setState({ data, error: '', loading: false });
      },
      (err) => {
        if (current) setState((prev) => ({ ...prev, error: err.message, loading: false }));
      }
    );
    return () => {
      current = false; // this request is stale once deps change or the page unmounts
    };
    // `load` is a new function on every render; `deps` says when to load again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  // Lets a page change the loaded data, e.g. after cancelling one order in a list.
  const setData = useCallback(
    (update) =>
      setState((prev) => ({ ...prev, data: typeof update === 'function' ? update(prev.data) : update })),
    []
  );

  return { ...state, reload, setData };
}
