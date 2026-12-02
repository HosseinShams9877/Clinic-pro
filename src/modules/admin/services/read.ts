import { panelDb as db } from "@/modules/panels/services/db";
import type { PanelActor } from "@/modules/panels/services/session";
import { allow } from "@/modules/panels/services/shared-workflow";
import { getDoctors, getLoans } from "@/modules/panels/services/clinical-records";
import { readLabPublisher } from "@/modules/labs/services/publisher";
import { panelPermissions, permissionFlags } from "./permissions";
import { cmsPermission } from "./cms";
import { campaignRecord, clubAudience, cmsRecord, getClubRules, shiftGroup, storedRecords } from "./records";
import { getAdminThreads } from "@/modules/panels/services/threads";
import { readPersonnelRequestsForAdmin } from "@/modules/personnel/services/read";

export async function readAdmin(actor: PanelActor) {
  allow(actor, "admin");
  const access = await panelPermissions(actor);
  const [users, doctors, labs, loans, staff, shifts, requests, records, rules, threads, recipients, patients] = await Promise.all([
    db.user.findMany({ orderBy: [{ role: "asc" }, { displayName: "asc" }], select: {
      id: true, displayName: true, username: true, role: true, enabled: true, doctorAssignments: { select: { doctorId: true } },
      patient: { select: { mobile: true } }, personnel: { select: { mobile: true } },
    } }),
    getDoctors(),
    readLabPublisher(actor),
    access.adminLoans ? getLoans() : [],
    access.adminShifts ? db.personnelProfile.findMany({ where: { user: { enabled: true } },
      select: { id: true, position: true, unit: true, user: { select: { displayName: true } } } }) : [],
    access.adminShifts ? db.shift.findMany({ orderBy: { date: "desc" }, take: 250,
      select: { id: true, personnelId: true, date: true, type: true, startTime: true, endTime: true,
        personnel: { select: { user: { select: { displayName: true } } } } } }) : [],
    access.adminMessages ? readPersonnelRequestsForAdmin() : [],
    db.panelAdminRecord.findMany({ where: { OR: ["permission:", "cms:", "shift-group:", "campaign:", "audience:"]
      .map((prefix) => ({ key: { startsWith: prefix } })) } }), getClubRules(),
    access.adminMessages ? getAdminThreads() : [],
    access.adminMessages ? db.user.findMany({ where: { enabled: true, role: { in: ["patient", "personnel"] } },
      orderBy: { displayName: "asc" }, select: { id: true, displayName: true, role: true, username: true,
        patient: { select: { mobile: true } }, personnel: { select: { mobile: true, position: true } } } }) : [],
    access.adminClub ? db.patientProfile.findMany({ where: { user: { enabled: true } }, orderBy: { user: { displayName: "asc" } },
      select: { id: true, fileCode: true, user: { select: { displayName: true } } } }) : [],
  ]);
  return { actor: { id: actor.id, name: actor.displayName }, access,
    users: users.map(({ patient, personnel, ...user }) => ({ ...user, phone: patient?.mobile ?? personnel?.mobile ?? "" })),
    doctors, labs, loans, rules,
    staff: staff.map((row) => ({ id: row.id, name: row.user.displayName, position: row.position, unit: row.unit })),
    shifts: shifts.map(({ personnel, ...row }) => ({ ...row, name: personnel.user.displayName })),
    requests, threads,
    recipients: recipients.map((row) => ({ id: row.id, name: row.displayName, username: row.username, role: row.role,
      phone: row.patient?.mobile ?? row.personnel?.mobile ?? "", position: row.personnel?.position || "" })),
    flags: storedRecords(records, "permission:", permissionFlags),
    contents: storedRecords(records, "cms:", cmsRecord).filter(({ id }) => {
      const permission = cmsPermission(id);
      return permission && access[permission];
    }),
    groups: access.adminShifts ? storedRecords(records, "shift-group:", shiftGroup).filter(({ value }) => !value.deletedAt) : [],
    campaigns: access.adminClub ? storedRecords(records, "campaign:", campaignRecord) : [],
    audiences: access.adminClub ? storedRecords(records, "audience:", clubAudience) : [],
    patients: patients.map((row) => ({ id: row.id, name: row.user.displayName, code: row.fileCode })),
  };
}
