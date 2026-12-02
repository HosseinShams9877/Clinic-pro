import type { z } from "zod";
import type { publishLabAction } from "../schemas/actions";
import type { readLabPublisher } from "../services/publisher";

export type PublishLabAction = z.infer<typeof publishLabAction>;
export type LabPublisherData = Awaited<ReturnType<typeof readLabPublisher>>;
