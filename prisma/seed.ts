import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Shayona LIMS…");

  // ── Roles ──────────────────────────────
  const roleDefs = [
    { name: "SYSTEM_ADMIN" as const, displayName: "System Admin", description: "Full system access" },
    { name: "LAB_TECHNOLOGIST" as const, displayName: "Lab Technologist", description: "Sample handling & result entry" },
    { name: "PATHOLOGIST" as const, displayName: "Pathologist / Lab Director", description: "Result verification & report sign-off" },
    { name: "FRONT_DESK" as const, displayName: "Front Desk / Receptionist", description: "Patient registration & billing" },
    { name: "SAMPLE_COLLECTOR" as const, displayName: "Sample Collector", description: "Field/OPD sample collection" },
  ];

  const roles: Record<string, any> = {};
  for (const r of roleDefs) {
    roles[r.name] = await prisma.role.upsert({
      where: { name: r.name },
      update: {},
      create: r,
    });
  }

  // ── Branch ──────────────────────────────
  const branch = await prisma.branch.upsert({
    where: { code: "HO" },
    update: {},
    create: {
      code: "HO",
      name: "Shayona Diagnostics — Head Office",
      address: "SG Highway, Ahmedabad, Gujarat",
      cityName: "Ahmedabad",
      phone: "079-40000000",
      email: "info@shayonalims.local",
      isHeadOffice: true,
    },
  });

  // ── Admin user ──────────────────────────────
  const adminUsername = process.env.SEED_ADMIN_USERNAME || "admin";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "admin123";
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@shayonalims.local";

  await prisma.user.upsert({
    where: { username: adminUsername },
    update: {},
    create: {
      username: adminUsername,
      email: adminEmail,
      fullName: "System Administrator",
      passwordHash: await bcrypt.hash(adminPassword, 10),
      roleId: roles.SYSTEM_ADMIN.id,
      branchId: branch.id,
    },
  });

  // Sample non-admin users for each role, for demoing RBAC
  const demoUsers = [
    { username: "tech1", fullName: "Priya Shah", role: "LAB_TECHNOLOGIST" },
    { username: "pathologist1", fullName: "Dr. Kunal Mehta", role: "PATHOLOGIST" },
    { username: "frontdesk1", fullName: "Ritu Patel", role: "FRONT_DESK" },
    { username: "collector1", fullName: "Aman Joshi", role: "SAMPLE_COLLECTOR" },
  ];
  for (const u of demoUsers) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: {
        username: u.username,
        email: `${u.username}@shayonalims.local`,
        fullName: u.fullName,
        passwordHash: await bcrypt.hash("password123", 10),
        roleId: roles[u.role].id,
        branchId: branch.id,
      },
    });
  }

  // ── Default role permissions ──────────────────────────────
  const defaultPerms: Record<string, Record<string, string[]>> = {
    LAB_TECHNOLOGIST: {
      patients: ["canView"],
      sample_collection: ["canView", "canAdd", "canEdit"],
      sample_accessioning: ["canView", "canAdd", "canEdit"],
      result_entry: ["canView", "canAdd", "canEdit"],
      masters: ["canView"],
    },
    PATHOLOGIST: {
      patients: ["canView"],
      result_entry: ["canView", "canEdit", "canApprove"],
      authorization: ["canView", "canAdd", "canApprove"],
      masters: ["canView"],
    },
    FRONT_DESK: {
      patients: ["canView", "canAdd", "canEdit"],
      sample_registration: ["canView", "canAdd", "canEdit"],
      billing: ["canView", "canAdd"],
      masters: ["canView"],
    },
    SAMPLE_COLLECTOR: {
      sample_collection: ["canView", "canAdd", "canEdit"],
      patients: ["canView"],
    },
  };

  for (const [roleName, modules] of Object.entries(defaultPerms)) {
    for (const [module, actions] of Object.entries(modules)) {
      const data: Record<string, boolean> = {};
      for (const a of actions) data[a] = true;
      await prisma.permission.upsert({
        where: { roleId_module: { roleId: roles[roleName].id, module } },
        update: data,
        create: { roleId: roles[roleName].id, module, ...data },
      });
    }
  }

  // ── Masters: geography, payment modes, specimens, units, methods ──────────────
  const india = await prisma.country.upsert({
    where: { name: "India" },
    update: {},
    create: { name: "India", isoCode: "IN" },
  });
  const gujarat = await prisma.state.upsert({
    where: { name_countryId: { name: "Gujarat", countryId: india.id } },
    update: {},
    create: { name: "Gujarat", countryId: india.id },
  });
  await prisma.city.upsert({
    where: { name_stateId: { name: "Ahmedabad", stateId: gujarat.id } },
    update: {},
    create: { name: "Ahmedabad", stateId: gujarat.id },
  });

  for (const name of ["Cash", "Card", "UPI", "Insurance", "Net Banking"]) {
    await prisma.paymentMode.upsert({ where: { name }, update: {}, create: { name } });
  }

  const bloodSpecimen = await prisma.specimen.upsert({
    where: { code: "BLD" },
    update: {},
    create: { code: "BLD", name: "Blood (EDTA)", containerType: "Vacutainer", color: "Purple" },
  });
  const serumSpecimen = await prisma.specimen.upsert({
    where: { code: "SER" },
    update: {},
    create: { code: "SER", name: "Serum", containerType: "Vacutainer (SST)", color: "Yellow" },
  });

  const mgdl = await prisma.unit.upsert({ where: { name: "mg/dL" }, update: {}, create: { name: "mg/dL" } });
  const gdl = await prisma.unit.upsert({ where: { name: "g/dL" }, update: {}, create: { name: "g/dL" } });
  const perCumm = await prisma.unit.upsert({ where: { name: "/cumm" }, update: {}, create: { name: "/cumm" } });
  const percent = await prisma.unit.upsert({ where: { name: "%" }, update: {}, create: { name: "%" } });
  const uiuL = await prisma.unit.upsert({ where: { name: "IU/L" }, update: {}, create: { name: "IU/L" } });

  await prisma.testingMethod.upsert({ where: { name: "Colorimetric" }, update: {}, create: { name: "Colorimetric" } });
  await prisma.testingMethod.upsert({ where: { name: "CLIA" }, update: {}, create: { name: "CLIA" } });

  await prisma.barcodeConfig.upsert({
    where: { id: (await prisma.barcodeConfig.findFirst())?.id ?? "___seed___" },
    update: {},
    create: { prefix: "SH", startingSeq: 100000, labelWidthMm: 50, labelHeightMm: 25 },
  });

  // ── Demo Doctor & Referral ──────────────────────────────
  await prisma.doctor.upsert({
    where: { code: "DOC-001" },
    update: {},
    create: {
      code: "DOC-001",
      title: "Dr.",
      firstName: "Nirav",
      lastName: "Trivedi",
      specialization: "General Physician",
      phone: "9876543210",
      commissionPct: 10,
    },
  });

  // ── Demo Test Catalog: CBC + Hemoglobin, LFT sample ──────────────
  const cbc = await prisma.test.upsert({
    where: { code: "CBC" },
    update: {},
    create: {
      code: "CBC",
      name: "Complete Blood Count",
      shortName: "CBC",
      specimenId: bloodSpecimen.id,
      price: 350,
      tatHours: 6,
      reportFormat: "Numeric",
      isPanicEnabled: true,
    },
  });

  const hb = await prisma.testParameter.upsert({
    where: { id: (await prisma.testParameter.findFirst({ where: { testId: cbc.id, name: "Hemoglobin" } }))?.id ?? "___seed___" },
    update: {},
    create: { testId: cbc.id, name: "Hemoglobin", unitId: gdl.id, displayOrder: 1 },
  });
  await prisma.referenceRange.upsert({
    where: { id: (await prisma.referenceRange.findFirst({ where: { testParameterId: hb.id, gender: "MALE" } }))?.id ?? "___seed___" },
    update: {},
    create: {
      testParameterId: hb.id,
      gender: "MALE",
      ageMinYears: 12,
      ageMaxYears: 120,
      lowValue: 13,
      highValue: 17,
      panicLow: 6,
      panicHigh: 20,
    },
  });
  await prisma.referenceRange.upsert({
    where: { id: (await prisma.referenceRange.findFirst({ where: { testParameterId: hb.id, gender: "FEMALE" } }))?.id ?? "___seed___" },
    update: {},
    create: {
      testParameterId: hb.id,
      gender: "FEMALE",
      ageMinYears: 12,
      ageMaxYears: 120,
      lowValue: 12,
      highValue: 15.5,
      panicLow: 6,
      panicHigh: 20,
    },
  });

  const wbc = await prisma.testParameter.upsert({
    where: { id: (await prisma.testParameter.findFirst({ where: { testId: cbc.id, name: "WBC Count" } }))?.id ?? "___seed___" },
    update: {},
    create: { testId: cbc.id, name: "WBC Count", unitId: perCumm.id, displayOrder: 2 },
  });
  await prisma.referenceRange.upsert({
    where: { id: (await prisma.referenceRange.findFirst({ where: { testParameterId: wbc.id } }))?.id ?? "___seed___" },
    update: {},
    create: {
      testParameterId: wbc.id,
      gender: "ANY",
      ageMinYears: 0,
      ageMaxYears: 120,
      lowValue: 4000,
      highValue: 11000,
      panicLow: 2000,
      panicHigh: 30000,
    },
  });

  const lft = await prisma.test.upsert({
    where: { code: "LFT" },
    update: {},
    create: {
      code: "LFT",
      name: "Liver Function Test",
      shortName: "LFT",
      specimenId: serumSpecimen.id,
      price: 600,
      tatHours: 12,
      reportFormat: "Numeric",
    },
  });
  const sgpt = await prisma.testParameter.upsert({
    where: { id: (await prisma.testParameter.findFirst({ where: { testId: lft.id, name: "SGPT (ALT)" } }))?.id ?? "___seed___" },
    update: {},
    create: { testId: lft.id, name: "SGPT (ALT)", unitId: uiuL.id, displayOrder: 1 },
  });
  await prisma.referenceRange.upsert({
    where: { id: (await prisma.referenceRange.findFirst({ where: { testParameterId: sgpt.id } }))?.id ?? "___seed___" },
    update: {},
    create: { testParameterId: sgpt.id, gender: "ANY", ageMinYears: 0, ageMaxYears: 120, lowValue: 7, highValue: 56 },
  });

  // ── Demo Panel ──────────────────────────────
  const panel = await prisma.panel.upsert({
    where: { code: "FBC" },
    update: {},
    create: { code: "FBC", name: "Full Body Checkup — Basic", price: 899 },
  });
  await prisma.panelTest.upsert({
    where: { panelId_testId: { panelId: panel.id, testId: cbc.id } },
    update: {},
    create: { panelId: panel.id, testId: cbc.id },
  });
  await prisma.panelTest.upsert({
    where: { panelId_testId: { panelId: panel.id, testId: lft.id } },
    update: {},
    create: { panelId: panel.id, testId: lft.id },
  });

  console.log("Seed complete.");
  console.log(`Admin login → username: ${adminUsername} / password: ${adminPassword}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
