import { toAsciiDigits, toLocaleDigits } from "./digits";

const grouped = new Intl.NumberFormat("fa-IR");
export const faNumber = (value: number) => grouped.format(value);
export const faText = (value: string | number) => toLocaleDigits("fa", value);
export const money = (value: number) => faNumber(value) + " تومان";
export const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
export const normalizedSearch = (value: string) => toAsciiDigits(value).trim().toLowerCase()
  .replaceAll("ي", "ی").replaceAll("ك", "ک").replace(/[\s‌]+/g, " ");

export function amountText(value: string) {
  const digits = toAsciiDigits(value).replace(/\D/g, "");
  return digits ? faText(digits.replace(/\B(?=(\d{3})+(?!\d))/g, "٬")) : "";
}

export function parseAmount(value: string) {
  const digits = toAsciiDigits(value).trim().replace(/[,٬]/g, "");
  if (!/^\d+$/.test(digits)) return 0;
  const amount = Number(digits);
  return Number.isSafeInteger(amount) ? amount : 0;
}
