import { z } from "zod";

export const panelFileId = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/);
