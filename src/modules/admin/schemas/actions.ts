import { z } from "zod";
import { amount, date, id, mobile, nationalId, text, time } from "@/core/api/fields";
import { panelTitles, type PanelRole } from "@/modules/panels/roles";
import { permissions, type Permission } from "../content/permissions";
import { composeThreadAction } from "@/modules/panels/schemas/threads";

export const panelPassword = z.string().min(12).max(72).refine((value) => new TextEncoder().encode(value).length <= 72);
const username = z.string().trim().toLowerCase().regex(/^[a-z0-9_.-]{1,64}$/);
const role = z.custom<PanelRole>((value) => typeof value === "string" && Object.hasOwn(panelTitles, value));
export const userAction = z.object({ action: z.literal("adminUser"), id: id.optional(),
  name: text(90).min(1), username, role, enabled: z.boolean(), password: panelPassword.optional(),
  nationalCode: nationalId.optional(), mobile: mobile.optional(), code: text(40).min(1).optional(),
  position: text(80).optional(), unit: text(80).optional(), start: date.optional(),
});
const permission = z.custom<Permission>((value) => typeof value === "string" && Object.hasOwn(permissions, value));
export const permissionAction = z.object({
  action: z.literal("adminPermission"), scope: z.enum(["role", "user"]), target: id,
  permission, value: z.boolean().nullable(),
});
export const assignmentAction = z.object({
  action: z.literal("adminAssignment"), secretaryId: id, doctorIds: z.array(id).max(50),
});
export const requestAction = z.object({
  action: z.literal("adminRequest"), id, status: z.enum(["approved", "rejected"]), response: text(500).default(""),
});
export const shiftAction = z.object({
  action: z.literal("adminShifts"), personnelIds: z.array(id).min(1).max(60), date,
  type: z.enum(["morning", "evening", "night", "rest"]), start: time.optional(), end: time.optional(),
});
export const shiftGroupAction = z.object({
  action: z.literal("adminShiftGroup"), id: id.optional(), name: text(80).min(1), members: z.array(id).min(1).max(60),
});
export const shiftGroupDeleteAction = z.object({ action: z.literal("adminShiftGroupDelete"), id });
export const passwordAction = z.object({
  action: z.literal("panelPassword"), current: z.string().min(1).max(72).refine((value) => new TextEncoder().encode(value).length <= 72),
  next: panelPassword,
});
export const cmsValue = z.union([z.string().max(8000), z.object({ src: text(256).min(1), alt: text(300).optional() }), z.null()]);
export const cmsAction = z.object({
  action: z.literal("adminCms"), slot: id, mode: z.enum(["draft", "publish"]), base: z.number().int().nonnegative(),
  value: cmsValue, restored: z.number().int().nonnegative().optional(),
});
export const cmsDeleteAction = z.object({ action: z.literal("adminCmsDelete"), slot: id, seq: z.number().int().positive().optional() });
export const campaignFields = z.object({
  title: text(100).min(1), summary: text(2000).min(1), from: date, to: date,
  kind: z.enum(["survey", "visit", "discount", "notice", "occasion", "custom"]), points: z.number().int().min(0).max(10_000),
  discount: z.number().int().min(0).max(100), targetIds: z.array(id).max(300),
});
export const campaignAction = campaignFields.extend({
  action: z.literal("adminCampaign"), id: id.optional(), publish: z.boolean(),
});
export const clubAudienceAction = z.object({ action: z.literal("adminClubAudience"), id: id.optional(),
  name: text(90).min(1), patientIds: z.array(id).min(1).max(300) });
export const clubRules = z.object({ survey: z.number().int().min(0).max(10_000),
  visit: z.number().int().min(0).max(10_000), discount: z.number().int().min(1).max(10_000) });
export const clubRulesAction = clubRules.extend({ action: z.literal("adminClubRules") });
export const adminLoanAction = z.object({ action: z.literal("adminLoan"), id,
  status: z.enum(["approved", "rejected", "deposited"]), amount: amount.optional(),
  date: date.optional(), reference: text(80).optional(), record: text(80).optional() });

export const adminActions = [userAction, permissionAction, assignmentAction, composeThreadAction, requestAction,
  shiftAction, shiftGroupAction, shiftGroupDeleteAction, passwordAction, cmsAction, cmsDeleteAction, campaignAction, clubAudienceAction,
  clubRulesAction, adminLoanAction] as const;
