import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "../services/api";

export interface ThreadSummary {
  id: number;
  title: string | null;
  review_type: string;
  archived: boolean;
  created_at: string;
  updated_at: string;
  paper_count: number;
}

export interface ThreadDetail extends ThreadSummary {
  messages: Array<Record<string, unknown>>;
  meta: Record<string, unknown>;
  paper_ids: string[];
  papers: Array<Record<string, unknown>>;
}

interface ThreadsContextValue {
  threads: ThreadSummary[];
  activeThreadId: number | undefined;
  activeThreadDetail: ThreadDetail | null;
  isInitialLoading: boolean;
  isDetailLoading: boolean;
  hasCachedData: boolean;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  loadThreads: () => Promise<void>;
  getThreadDetail: (
    threadId: number,
    options?: { forceRefresh?: boolean },
  ) => Promise<ThreadDetail | null>;
  invalidateThreadCache: (threadId?: number) => void;
  handleCreateThread: () => Promise<void>;
  handleSelectThread: (id: number) => void;
  ensureThread: (
    suggestedTitle: string,
    reviewType: string,
  ) => Promise<number | undefined>;
  handleRenameThread: (threadId: number, newTitle: string) => Promise<void>;
  handleDeleteThread: (threadId: number) => Promise<void>;
}

const STORAGE_THREADS_KEY = "disco:cache:threads:v1";
const STORAGE_ACTIVE_ID_KEY = "disco:cache:active_thread_id:v1";

function readCachedThreads(): ThreadSummary[] {
  try {
    const raw = localStorage.getItem(STORAGE_THREADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ThreadSummary[]) : [];
  } catch {
    return [];
  }
}

function readCachedActiveId(
  fallbackThreads: ThreadSummary[],
): number | undefined {
  try {
    const raw = localStorage.getItem(STORAGE_ACTIVE_ID_KEY);
    if (raw) {
      const id = Number(raw);
      if (Number.isFinite(id) && fallbackThreads.some((t) => t.id === id)) {
        return id;
      }
    }
  } catch {
    // erro silencioso
  }
  return fallbackThreads[0]?.id;
}

const ThreadsContext = createContext<ThreadsContextValue | null>(null);

export function ThreadsProvider({ children }: { children: ReactNode }) {
  const initialCached = useMemo(() => readCachedThreads(), []);

  const [threads, setThreads] = useState<ThreadSummary[]>(initialCached);
  const [activeThreadId, setActiveThreadId] = useState<number | undefined>(() =>
    readCachedActiveId(initialCached),
  );
  const [activeThreadDetail, setActiveThreadDetail] =
    useState<ThreadDetail | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(
    initialCached.length === 0,
  );
  const [isDetailLoading, setIsDetailLoading] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const detailCacheRef = useRef(new Map<number, ThreadDetail>());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_THREADS_KEY, JSON.stringify(threads));
    } catch {
      // ignora quota exceeded
    }
  }, [threads]);

  useEffect(() => {
    try {
      if (activeThreadId !== undefined) {
        localStorage.setItem(STORAGE_ACTIVE_ID_KEY, String(activeThreadId));
      } else {
        localStorage.removeItem(STORAGE_ACTIVE_ID_KEY);
      }
    } catch {
      // ignora erro de storage
    }
  }, [activeThreadId]);

  const loadThreads = useCallback(async () => {
    const maxAttempts = 8;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const res = await apiFetch("/history");
        const data = (await res.json()) as ThreadSummary[];

        setThreads(data);
        setActiveThreadId((prev) => {
          if (prev !== undefined && data.some((t) => t.id === prev)) {
            return prev;
          }
          return data[0]?.id;
        });
        setIsInitialLoading(false);
        return;
      } catch (err) {
        if (attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 1200));
        } else {
          console.warn(
            "[ThreadsContext] Sidecar indisponível; mantendo cache local:",
            err,
          );
          setIsInitialLoading(false);
        }
      }
    }
  }, []);

  useEffect(() => {
    void loadThreads();
  }, [loadThreads]);

  const getThreadDetail = useCallback(
    async (
      threadId: number,
      options?: { forceRefresh?: boolean },
    ): Promise<ThreadDetail | null> => {
      if (!options?.forceRefresh && detailCacheRef.current.has(threadId)) {
        const cached = detailCacheRef.current.get(threadId)!;
        setActiveThreadDetail(cached);
        return cached;
      }

      setIsDetailLoading(true);
      try {
        const res = await apiFetch(`/history/${threadId}`);
        const detail = (await res.json()) as ThreadDetail;
        detailCacheRef.current.set(threadId, detail);
        setActiveThreadDetail(detail);
        return detail;
      } catch (err) {
        console.error(
          `[ThreadsContext] Falha ao carregar detalhes da thread ${threadId}:`,
          err,
        );
        return null;
      } finally {
        setIsDetailLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (activeThreadId === undefined) {
      setActiveThreadDetail(null);
      return;
    }
    void getThreadDetail(activeThreadId);
  }, [activeThreadId, getThreadDetail]);

  const invalidateThreadCache = useCallback((threadId?: number) => {
    if (threadId !== undefined) {
      detailCacheRef.current.delete(threadId);
    } else {
      detailCacheRef.current.clear();
    }
  }, []);

  const handleCreateThread = useCallback(async () => {
    try {
      const res = await apiFetch("/history", {
        method: "POST",
        body: JSON.stringify({ title: `Grupo ${threads.length + 1}` }),
      });
      const created = (await res.json()) as ThreadSummary;
      setThreads((prev) => [created, ...prev]);
      setActiveThreadId(created.id);
      setSidebarOpen(false);
    } catch (err) {
      console.error("[ThreadsContext] Erro ao criar grupo de análise:", err);
    }
  }, [threads.length]);

  const handleSelectThread = useCallback((id: number) => {
    setActiveThreadId(id);
    setSidebarOpen(false);
  }, []);

  const ensureThread = useCallback(
    async (
      suggestedTitle: string,
      reviewType: string,
    ): Promise<number | undefined> => {
      if (activeThreadId !== undefined) return activeThreadId;

      try {
        const res = await apiFetch("/history", {
          method: "POST",
          body: JSON.stringify({
            title: suggestedTitle || `Grupo ${threads.length + 1}`,
            review_type: reviewType,
          }),
        });
        const created = (await res.json()) as ThreadSummary;
        setThreads((prev) => [created, ...prev]);
        setActiveThreadId(created.id);
        return created.id;
      } catch (err) {
        console.error(
          "[ThreadsContext] Falha ao criar sessão automática:",
          err,
        );
        return undefined;
      }
    },
    [activeThreadId, threads.length],
  );

  const handleRenameThread = useCallback(
    async (threadId: number, newTitle: string) => {
      const trimmed = newTitle.trim();
      if (!trimmed) return;

      let previousTitle: string | null = null;
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id === threadId) {
            previousTitle = t.title;
            return { ...t, title: trimmed };
          }
          return t;
        }),
      );

      if (trimmed === (previousTitle ?? "")) return;

      const cachedDetail = detailCacheRef.current.get(threadId);
      if (cachedDetail) {
        detailCacheRef.current.set(threadId, {
          ...cachedDetail,
          title: trimmed,
        });
      }

      try {
        const res = await apiFetch(`/history/${threadId}`, {
          method: "PATCH",
          body: JSON.stringify({ title: trimmed }),
        });
        const updated = (await res.json()) as ThreadSummary;
        setThreads((prev) =>
          prev.map((t) => (t.id === threadId ? { ...t, ...updated } : t)),
        );
      } catch (err) {
        console.error("[ThreadsContext] Erro ao renomear grupo:", err);
        setThreads((prev) =>
          prev.map((t) =>
            t.id === threadId ? { ...t, title: previousTitle } : t,
          ),
        );
      }
    },
    [],
  );

  const handleDeleteThread = useCallback(async (threadId: number) => {
    let snapshot: ThreadSummary[] = [];
    setThreads((prev) => {
      snapshot = prev;
      return prev.filter((t) => t.id !== threadId);
    });

    detailCacheRef.current.delete(threadId);

    setActiveThreadId((prevActive) => {
      if (prevActive !== threadId) return prevActive;
      const remaining = snapshot.filter((t) => t.id !== threadId);
      return remaining[0]?.id;
    });

    try {
      await apiFetch(`/history/${threadId}`, {
        method: "DELETE",
      });
    } catch (err) {
      console.error("[ThreadsContext] Erro ao excluir grupo:", err);
      setThreads(snapshot);
    }
  }, []);

  const value = useMemo<ThreadsContextValue>(
    () => ({
      threads,
      activeThreadId,
      activeThreadDetail,
      isInitialLoading,
      isDetailLoading,
      hasCachedData: initialCached.length > 0,
      sidebarOpen,
      setSidebarOpen,
      loadThreads,
      getThreadDetail,
      invalidateThreadCache,
      handleCreateThread,
      handleSelectThread,
      ensureThread,
      handleRenameThread,
      handleDeleteThread,
    }),
    [
      threads,
      activeThreadId,
      activeThreadDetail,
      isInitialLoading,
      isDetailLoading,
      initialCached.length,
      sidebarOpen,
      loadThreads,
      getThreadDetail,
      invalidateThreadCache,
      handleCreateThread,
      handleSelectThread,
      ensureThread,
      handleRenameThread,
      handleDeleteThread,
    ],
  );

  return (
    <ThreadsContext.Provider value={value}>{children}</ThreadsContext.Provider>
  );
}

export function useThreadsContext(): ThreadsContextValue {
  const ctx = useContext(ThreadsContext);
  if (!ctx) {
    throw new Error(
      "useThreadsContext deve ser usado dentro de <ThreadsProvider>",
    );
  }
  return ctx;
}
