import { z } from "zod";

export const referralAttachment = z.custom<File>((value) => typeof File !== "undefined" && value instanceof File)
  .refine((file) => file.size > 0 && file.size <= 1024 * 1024 && ["image/jpeg", "image/png", "image/webp"].includes(file.type),
    "عکس برگه را با فرمت JPG، PNG یا WebP و حداکثر حجم ۱ مگابایت انتخاب کنید.");
