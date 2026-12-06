// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { useFetch } from './useFetch.js';

// A promise the test resolves or rejects by hand, to control timing.
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useFetch', () => {
  test('starts loading, then returns the data', async () => {
    const d = deferred();
    const { result } = renderHook(() => useFetch(() => d.promise, []));
    expect(result.current).toMatchObject({ data: undefined, error: '', loading: true });

    await act(async () => d.resolve(['order-1']));
    expect(result.current).toMatchObject({ data: ['order-1'], error: '', loading: false });
  });

  test('turns a failed request into an error message', async () => {
    const { result } = renderHook(() => useFetch(() => Promise.reject(new Error('Cannot reach the server.')), []));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Cannot reach the server.');
    expect(result.current.data).toBeUndefined();
  });

  test('loads again when a dependency changes', async () => {
    const calls = [];
    const { result, rerender } = renderHook(
      ({ id }) =>
        useFetch(() => {
          calls.push(id);
          return Promise.resolve(`product ${id}`);
        }, [id]),
      { initialProps: { id: 7 } }
    );
    await waitFor(() => expect(result.current.data).toBe('product 7'));

    rerender({ id: 3 });
    await waitFor(() => expect(result.current.data).toBe('product 3'));
    expect(calls).toEqual([7, 3]);
  });

  test('does not load again when an unrelated render happens', async () => {
    let calls = 0;
    const { rerender } = renderHook(() =>
      useFetch(() => {
        calls += 1;
        return Promise.resolve('x');
      }, [])
    );
    await waitFor(() => expect(calls).toBe(1));
    rerender();
    rerender();
    expect(calls).toBe(1);
  });

  test('ignores a slow old response that arrives after a newer one (race condition)', async () => {
    const slow = deferred();
    const fast = deferred();
    const { result, rerender } = renderHook(
      ({ id }) => useFetch(() => (id === 7 ? slow.promise : fast.promise), [id]),
      { initialProps: { id: 7 } }
    );

    rerender({ id: 3 }); // the user opens another product before the first one loaded
    await act(async () => fast.resolve('product 3'));
    await act(async () => slow.resolve('product 7')); // the old request finishes last
    expect(result.current.data).toBe('product 3');
  });

  test('ignores a stale error too', async () => {
    const slow = deferred();
    const { result, rerender } = renderHook(
      ({ id }) => useFetch(() => (id === 1 ? slow.promise : Promise.resolve('fresh')), [id]),
      { initialProps: { id: 1 } }
    );
    rerender({ id: 2 });
    await waitFor(() => expect(result.current.data).toBe('fresh'));
    await act(async () => slow.reject(new Error('old failure')));
    expect(result.current.error).toBe('');
  });

  test('reload() runs the request again and clears the old error', async () => {
    let attempt = 0;
    const { result } = renderHook(() =>
      useFetch(() => {
        attempt += 1;
        return attempt === 1 ? Promise.reject(new Error('Server is down')) : Promise.resolve('ok');
      }, [])
    );
    await waitFor(() => expect(result.current.error).toBe('Server is down'));

    act(() => result.current.reload());
    await waitFor(() => expect(result.current.data).toBe('ok'));
    expect(result.current.error).toBe('');
    expect(attempt).toBe(2);
  });

  test('setData updates the loaded data, with a value or an updater function', async () => {
    const { result } = renderHook(() => useFetch(() => Promise.resolve([{ id: 'a', status: 'APPROVED' }]), []));
    await waitFor(() => expect(result.current.data).toHaveLength(1));

    act(() => result.current.setData((list) => list.map((o) => ({ ...o, status: 'CANCELLED' }))));
    expect(result.current.data[0].status).toBe('CANCELLED');

    act(() => result.current.setData([]));
    expect(result.current.data).toEqual([]);
  });

  test('a response after the page has closed is ignored without errors', async () => {
    const d = deferred();
    const { result, unmount } = renderHook(() => useFetch(() => d.promise, []));
    unmount();
    await act(async () => d.resolve('late'));
    expect(result.current.data).toBeUndefined();
  });
});
