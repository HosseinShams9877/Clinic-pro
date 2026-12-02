import type { Prisma } from "@prisma/client";
import { panelDb as db } from "./db";
import type { PanelActor } from "./session";
import { readDoctor } from "@/modules/doctor/services/read";
import { readSecretary } from "@/modules/secretary/services/read";
import { readReception } from "@/modules/reception/services/read";
import { readAccounting } from "@/modules/accounting/services/read";
import { readPatient } from "@/modules/patient/services/read";
import { readPersonnel } from "@/modules/personnel/services/read";
import { secretaryVoiceScope } from "./booking-access";
import { hasPanelPermission } from "@/modules/admin/services/permissions";
import { readAdmin } from "@/modules/admin/services/read";

export function readPanel(actor: PanelActor) {
  switch (actor.role) {
    case "doctor": return readDoctor(actor);
    case "secretary": return readSecretary(actor);
    case "reception": return readReception(actor);
    case "accounting": return readAccounting();
    case "patient": return readPatient(actor);
    case "personnel": return readPersonnel(actor);
    case "admin": return readAdmin(actor);
  }
}

export async function privateFile(actor: PanelActor, id: string) {
  let access: Prisma.PanelFileWhereInput = { id: { equals: "" } };
  switch (actor.role) {
    case "doctor": access = { voice: { is: { doctorId: actor.doctorId, deletedAt: null } } }; break;
    case "secretary": access = { voice: { is: secretaryVoiceScope(actor.id) } }; break;
    case "reception": access = { request: { isNot: null } }; break;
    case "patient": access = { OR: [{ request: { is: { patientId: actor.patientId } } },
      ...(await hasPanelPermission(actor, "viewLabs") ? [{ lab: { is: { patientId: actor.patientId, status: "ready" } } }] : []),
    ] }; break;
    case "personnel": access = { OR: [
      { payslip: { is: { personnelId: actor.personnelId } } }, { document: { is: { personnelId: actor.personnelId } } },
      { circular: { isNot: null } },
    ] }; break;
    case "admin": {
      const permission = id.startsWith("cms-image-") ? "cmsImage" : id.startsWith("cms-video-") ? "cmsVideo" : null;
      if (permission && await hasPanelPermission(actor, permission)) access = { contentType: { startsWith: permission === "cmsImage" ? "image/" : "video/" } };
      break;
    }
  }
  return db.panelFile.findFirst({ where: { AND: [{ id }, access] }, select: { content: true, contentType: true, name: true } });
}
