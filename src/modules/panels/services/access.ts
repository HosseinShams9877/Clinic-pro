import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { sessionActor } from "./session";
import type { PanelRole } from "../roles";

export async function getPanelAccess(headerStore: Pick<Headers, "get">, role: PanelRole) {
  const request = new Request("http://localhost/panel/" + role, {
    headers: { cookie: headerStore.get("cookie") ?? "" },
  });
  const actor = await sessionActor(request);
  if (!actor) return { redirectTo: "/login" } as const;
  if (actor.role !== role) return { redirectTo: "/panel/" + actor.role } as const;
  return { actor } as const;
}

export async function requirePanelAccess(role: PanelRole) {
  const access = await getPanelAccess(await headers(), role);
  if (!access.actor) redirect(access.redirectTo);
  return access.actor;
}
