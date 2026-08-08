"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { generateCode } from "@/lib/utils";
import { revalidatePath } from "next/cache";

export async function createPatient(formData: FormData) {
  const session = await auth();
  if (!session) throw new Error("Unauthorized");

  const year = new Date().getFullYear();
  const countThisYear = await prisma.patient.count({
    where: { createdAt: { gte: new Date(`${year}-01-01`) } },
  });
  const patientCode = generateCode("PAT", countThisYear + 1, year);

  const dobRaw = formData.get("dateOfBirth") as string;
  const ageRaw = formData.get("ageYears") as string;

  const patient = await prisma.patient.create({
    data: {
      patientCode,
      titleName: (formData.get("titleName") as string) || undefined,
      firstName: formData.get("firstName") as string,
      lastName: (formData.get("lastName") as string) || undefined,
      gender: formData.get("gender") as any,
      dateOfBirth: dobRaw ? new Date(dobRaw) : undefined,
      ageYears: ageRaw ? Number(ageRaw) : undefined,
      phone: (formData.get("phone") as string) || undefined,
      email: (formData.get("email") as string) || undefined,
      address: (formData.get("address") as string) || undefined,
      cityName: (formData.get("cityName") as string) || undefined,
      branchId: (formData.get("branchId") as string) || undefined,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: (session.user as any).id,
      action: "CREATE",
      entityType: "Patient",
      entityId: patient.id,
      newValue: patient,
    },
  });

  revalidatePath("/patients");
  return patient;
}
