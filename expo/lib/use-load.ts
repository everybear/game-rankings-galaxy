import { useCallback, useEffect, useRef, useState } from "react";

type Load<T> = { data: T | null; error: unknown; loading: boolean; reload: () => Promise<void> };

/** Runs a request when `key` changes and keeps the last answer on screen while it runs again. */
export function useLoad<T>(fetcher: () => Promise<T>, key: string): Load<T> {
  const [state, setState] = useState<{ data: T | null; error: unknown; loading: boolean }>({ data: null, error: null, loading: true });
  const latest = useRef(fetcher);
  latest.current = fetcher;
  const run = useRef(0);
  const reload = useCallback(async () => {
    const mine = ++run.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await latest.current();
      if (mine === run.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (mine === run.current) setState((s) => ({ ...s, error, loading: false }));
    }
  }, []);
  useEffect(() => {
    setState({ data: null, error: null, loading: true });
    void reload();
  }, [key, reload]);
  return { ...state, reload };
}

type Page<T> = { items: T[]; nextOffset: number | null };
type Paged<T> = {
  items: T[]; loading: boolean; loadingMore: boolean; refreshing: boolean; error: unknown;
  loadMore: () => void; refresh: () => Promise<void>;
};

/** A list read a page at a time: the first page when `key` changes, the next when the end is reached. */
export function usePaged<T>(fetchPage: (offset: number) => Promise<Page<T>>, key: string): Paged<T> {
  const [items, setItems] = useState<T[]>([]);
  const [next, setNext] = useState<number | null>(0);
  const [phase, setPhase] = useState<"first" | "more" | "refresh" | "idle">("first");
  const [error, setError] = useState<unknown>(null);
  const latest = useRef(fetchPage);
  latest.current = fetchPage;
  const run = useRef(0);
  const busy = useRef(false);

  const first = useCallback(async (as: "first" | "refresh") => {
    const mine = ++run.current;
    busy.current = true;
    setPhase(as);
    setError(null);
    try {
      const page = await latest.current(0);
      if (mine !== run.current) return;
      setItems(page.items);
      setNext(page.nextOffset);
    } catch (e) {
      if (mine === run.current) setError(e);
    } finally {
      if (mine === run.current) { busy.current = false; setPhase("idle"); }
    }
  }, []);

  useEffect(() => {
    setItems([]);
    void first("first");
  }, [key, first]);

  const loadMore = useCallback(() => {
    if (busy.current || next === null) return;
    const mine = run.current;
    busy.current = true;
    setPhase("more");
    latest.current(next)
      .then((page) => {
        if (mine !== run.current) return;
        setItems((current) => [...current, ...page.items]);
        setNext(page.nextOffset);
      })
      .catch(() => { /* The rows already shown stay; reaching the end again retries. */ })
      .finally(() => { if (mine === run.current) { busy.current = false; setPhase("idle"); } });
  }, [next]);

  return { items, loading: phase === "first", loadingMore: phase === "more", refreshing: phase === "refresh", error, loadMore, refresh: () => first("refresh") };
}
