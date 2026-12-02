import { queryOptions, useQuery } from "@tanstack/react-query";
import { requestJson } from "@/core/api/client";
import { decodeSnapshot, usePanelAction, usePanelSnapshot } from "@/modules/panels/queries/panel-query";
import { panelKey } from "@/modules/panels/queries/key";
import type { AdminPanelAction, AdminPanelData } from "../types";
import type { CatalogSlot } from "../types/catalog";

const key = panelKey("admin");
const decode = (value: unknown) => decodeSnapshot<AdminPanelData>(value, ["users", "doctors", "contents", "groups"], "actor");
export const useAdminPanel = () => usePanelSnapshot(key, decode);
export const useAdminMutation = () => usePanelAction<AdminPanelData, AdminPanelAction>(key, decode);

const catalogQuery = queryOptions({
  queryKey: [...key, "catalog"], staleTime: 60_000,
  queryFn: async ({ signal }) => {
    const data = await requestJson("/api/panels/admin/catalog", { signal });
    if (!Array.isArray(data)) throw new Error("جایگاه‌های سایت در دسترس نیست.");
    return data as CatalogSlot[];
  },
});
export const useAdminCatalog = () => useQuery(catalogQuery);
