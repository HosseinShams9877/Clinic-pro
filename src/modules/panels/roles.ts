export const panelTitles = {
  doctor: "پنل پزشک",
  secretary: "پنل منشی مطب",
  reception: "پنل پذیرش",
  accounting: "پنل حسابداری",
  patient: "پنل بیمار",
  personnel: "پنل پرسنل",
} as const;

export type PanelRole = keyof typeof panelTitles;
export function isPanelRole(value: string): value is PanelRole {
  return Object.hasOwn(panelTitles, value);
}
