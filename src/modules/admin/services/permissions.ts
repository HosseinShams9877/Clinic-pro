import { z } from "zod";
import { panelDb as db } from "@/modules/panels/services/db";
import type { PanelActor } from "@/modules/panels/services/session";
import { permissions, type Permission } from "../content/permissions";

const flags = z.record(z.boolean());
const key = (scope: "role" | "user", id: string) => `permission:${scope}:${id}`;

export async function panelPermissions(actor: PanelActor) {
  const role = key("role", actor.role), individual = key("user", actor.id);
  const rows = await db.panelAdminRecord.findMany({ where: { key: { in: [role, individual] } }, select: { key: true, data: true } });
  const value = (id: string) => flags.safeParse(rows.find((row) => row.key === id)?.data).data ?? {};
  const overrides = { ...value(role), ...value(individual) };
  const entries = (Object.keys(permissions) as Permission[]).map((permission) => {
    const administrator = actor.role === "admin" && (permission === "adminUsers" || permission === "adminRoles");
    return [permission, administrator || (overrides[permission] ?? true)] as const;
  });
  return Object.fromEntries(entries) as Record<Permission, boolean>;
}

export async function hasPanelPermission(actor: PanelActor, permission: Permission) {
  return (await panelPermissions(actor))[permission];
}

export function hasActionPermission(actor: PanelActor, action: string) {
  return Object.hasOwn(permissions, action) ? hasPanelPermission(actor, action as Permission) : true;
}

export { key as permissionKey, flags as permissionFlags };
