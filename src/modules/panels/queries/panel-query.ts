import { queryOptions, useMutation, useSuspenseQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { ApiRequestError, requestJson } from "@/core/api/client";
import type { PanelAction } from "../types/actions";

const endpoint = "/api/panels";
const invalidResponse = "پاسخ سرور قابل خواندن نیست.";

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function panelOptions<T>(key: QueryKey, decode: (value: unknown) => T) {
  return queryOptions({
    queryKey: key,
    queryFn: async ({ signal }) => decode(await requestJson(endpoint, { signal })),
    staleTime: 25_000,
    refetchOnWindowFocus: true,
  });
}

export function usePanelSnapshot<T>(key: QueryKey, decode: (value: unknown) => T) {
  return useSuspenseQuery(panelOptions(key, decode));
}

export function usePanelAction<T, Action extends PanelAction>(key: QueryKey, decode: (value: unknown) => T) {
  const client = useQueryClient();
  return useMutation({
    scope: { id: key.join("/") },
    mutationFn: async ({ payload, file }: { payload: Action; file?: File }) => {
      let body: string | FormData;
      let headers: HeadersInit | undefined;
      if (file) {
        body = new FormData();
        body.set("payload", JSON.stringify(payload));
        body.set("file", file);
      } else {
        body = JSON.stringify(payload);
        headers = { "Content-Type": "application/json" };
      }
      const response = await requestJson(endpoint, { method: "POST", body, headers });
      if (!object(response) || !("data" in response)) throw new Error(invalidResponse);
      return {
        data: decode(response.data),
        code: object(response.result) && typeof response.result.code === "string" ? response.result.code : undefined,
      };
    },
    onMutate: async () => { await client.cancelQueries({ queryKey: key, exact: true }); },
    onSuccess: (response) => { client.setQueryData(key, response.data); },
    onError: (error) => {
      if (error instanceof ApiRequestError && error.status === 401) window.location.assign("/login");
    },
    retry: false,
  });
}

export function decodeSnapshot<T>(value: unknown, arrays: readonly (keyof T)[], record?: keyof T): T {
  if (!object(value) || arrays.some((key) => !Array.isArray(value[String(key)])) ||
      (record && !object(value[String(record)]))) throw new Error(invalidResponse);
  return value as T;
}
