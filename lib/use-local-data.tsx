"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 客户端数据加载 hook — 替代原服务端组件的顶层 await + revalidatePath。
 * loader 从 IndexedDB 读这一页需要的所有数据；保存后调用 reload() 重新拉取。
 *
 * 用法：
 *   const { data, loading, reload } = useLocalData(async () => {
 *     const profile = await loadProfile();
 *     return { profile };
 *   });
 *   if (loading || !data) return <Loading/>;
 */
export function useLocalData<T>(loader: () => Promise<T>): {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
} {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const aliveRef = useRef(true);

  const reload = useCallback(() => {
    setLoading(true);
    loaderRef
      .current()
      .then((d) => {
        if (aliveRef.current) {
          setData(d);
          setError(null);
        }
      })
      .catch((e: any) => {
        if (aliveRef.current) setError(e?.message ?? "加载失败");
      })
      .finally(() => {
        if (aliveRef.current) setLoading(false);
      });
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    reload();
    return () => {
      aliveRef.current = false;
    };
  }, [reload]);

  return { data, loading, error, reload };
}

/** 统一的加载占位 */
export function LoadingShell({ label = "加载中…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-20 text-slate-500 text-sm gap-2">
      <span className="inline-block w-4 h-4 border-2 border-cyan-brand border-t-transparent rounded-full animate-spin" />
      {label}
    </div>
  );
}
