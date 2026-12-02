import type { z } from "zod";
import type { cmsValue } from "../schemas/actions";

export type CmsValue = z.infer<typeof cmsValue>;
export type CatalogSlot = {
  id: string; page: string; section: string; label: string; url: string;
  kind: "image" | "video" | "text"; lang?: "fa" | "en" | "ar"; style?: "short" | "long";
  initial: CmsValue; optional?: boolean;
};
