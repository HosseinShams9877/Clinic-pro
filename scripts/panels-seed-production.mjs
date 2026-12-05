
import { hash } from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

// Shared password for doctor, secretary, reception,
// accounting, patient and personnel.
const SHARED_PASSWORD = "ClinicPanel!26Shared";

// Separate administrator password.
const ADMIN_PASSWORD = "AdminPanelReview!26Secure";

const accounts = [
  {
    username: "admin",
    role: "admin",
    displayName: "مدیر سامانه",
    password: ADMIN_PASSWORD,
  },
  {
    username: "doctor",
    role: "doctor",
    displayName: "پزشک",
    password: SHARED_PASSWORD,
  },
  {
    username: "secretary",
    role: "secretary",
    displayName: "منشی",
    password: SHARED_PASSWORD,
  },
  {
    username: "reception",
    role: "reception",
    displayName: "پذیرش",
    password: SHARED_PASSWORD,
  },
  {
    username: "accounting",
    role: "accounting",
    displayName: "حسابداری",
    password: SHARED_PASSWORD,
  },
  {
    username: "patient",
    role: "patient",
    displayName: "بیمار",
    password: SHARED_PASSWORD,
  },
  {
    username: "personnel",
    role: "personnel",
    displayName: "پرسنل",
    password: SHARED_PASSWORD,
  },
];

function validateEnvironment() {
  if (process.env.NODE_ENV !== "production") {
    throw new Error(
      "This seed can only run with NODE_ENV=production."
    );
  }

  if (process.env.CONFIRM_PRODUCTION_SEED !== "YES") {
    throw new Error(
      "Set CONFIRM_PRODUCTION_SEED=YES to confirm production seeding."
    );
  }

  const databaseUrl = process.env.DATABASE_URL ?? "";

  if (!/^postgres(?:ql)?:\/\//i.test(databaseUrl)) {
    throw new Error(
      "Production seed requires a PostgreSQL DATABASE_URL."
    );
  }

  for (const account of accounts) {
    const length = Buffer.byteLength(account.password, "utf8");

    if (length < 12 || length > 72) {
      throw new Error(
        `Invalid password length for ${account.username}.`
      );
    }
  }
}

async function ensureAccount(tx, account, passwordHash) {
  const existing = await tx.user.findUnique({
    where: { username: account.username },
  });

  if (existing && existing.role !== account.role) {
    throw new Error(
      `Username "${account.username}" already belongs to another role.`
    );
  }

  let user;

  if (existing) {
    user = await tx.user.update({
      where: { id: existing.id },
      data: {
        displayName: account.displayName,
        passwordHash,
        enabled: true,
      },
    });

    console.log(`Updated account: ${account.username}`);
  } else {
    user = await tx.user.create({
      data: {
        username: account.username,
        passwordHash,
        role: account.role,
        displayName: account.displayName,
        enabled: true,
      },
    });

    console.log(`Created account: ${account.username}`);
  }

  return user;
}

async function main() {
  validateEnvironment();

  console.log("Starting production panel-account seed...");

  await db.$transaction(async (tx) => {
    const users = {};

    for (const account of accounts) {
      const passwordHash = await hash(account.password, 12);

      users[account.role] = await ensureAccount(
        tx,
        account,
        passwordHash
      );
    }

    // Doctor profile
    let doctorProfile = await tx.doctor.findUnique({
      where: { userId: users.doctor.id },
    });

    if (!doctorProfile) {
      doctorProfile = await tx.doctor.create({
        data: {
          userId: users.doctor.id,
          specialty: "تکمیل نشده",
          sharePercentage: 0,
        },
      });

      console.log("Created doctor profile.");
    }

    // Secretary-Doctor relationship
    await tx.secretaryDoctor.upsert({
      where: {
        secretaryId_doctorId: {
          secretaryId: users.secretary.id,
          doctorId: doctorProfile.id,
        },
      },
      create: {
        secretaryId: users.secretary.id,
        doctorId: doctorProfile.id,
      },
      update: {},
    });

    console.log("Secretary linked to doctor.");

    // Patient profile
    const patientProfile = await tx.patientProfile.findUnique({
      where: { userId: users.patient.id },
    });

    if (!patientProfile) {
      await tx.patientProfile.create({
        data: {
          userId: users.patient.id,
          nationalCode: `PENDING-${users.patient.id}`,
          fileCode: `PENDING-${users.patient.id}`,
          mobile: "",
          points: 0,
        },
      });

      console.log("Created patient profile.");
    }

    // Personnel profile
    const personnelProfile = await tx.personnelProfile.findUnique({
      where: { userId: users.personnel.id },
    });

    if (!personnelProfile) {
      await tx.personnelProfile.create({
        data: {
          userId: users.personnel.id,
          staffCode: `PENDING-${users.personnel.id}`,
          nationalCode: `PENDING-${users.personnel.id}`,
          mobile: "",
          position: "تکمیل نشده",
          unit: "تکمیل نشده",
          employment: "تکمیل نشده",
          startDate: "تکمیل نشده",
        },
      });

      console.log("Created personnel profile.");
    }
  });

  console.log("------------------------------------");
  console.log("Production panel-account seed completed.");
  console.log("7 panel accounts are ready.");
  console.log("Doctor and secretary are linked.");
  console.log("No demo content was created.");
  console.log("------------------------------------");
}

try {
  await main();
} catch (error) {
  console.error("Production seed failed:", error);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
