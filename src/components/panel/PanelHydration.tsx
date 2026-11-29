import type { ReactNode } from "react";
import { dehydrate, HydrationBoundary, type QueryKey } from "@tanstack/react-query";
import { makeQueryClient } from "@/core/query/client";

export function PanelHydration<T>({ queryKey, snapshot, children }: {
  queryKey: QueryKey; snapshot: T; children: ReactNode;
}) {
  const requestCache = makeQueryClient();
  requestCache.setQueryData(queryKey, snapshot);
  return <HydrationBoundary state={dehydrate(requestCache)}>{children}</HydrationBoundary>;
}
