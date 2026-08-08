-- ═══════════════════════════════════════════════════════════════
-- Shayona LIMS — Full Database Schema (auto-generated from prisma/schema.prisma)
-- Paste into Neon's SQL Editor on an EMPTY database.
-- Run this FIRST if the database isn't already empty:
--   DROP SCHEMA public CASCADE; CREATE SCHEMA public;
-- ═══════════════════════════════════════════════════════════════

CREATE TYPE "RoleName" AS ENUM ('SYSTEM_ADMIN', 'LAB_TECHNOLOGIST', 'PATHOLOGIST', 'FRONT_DESK', 'SAMPLE_COLLECTOR');
CREATE TYPE "AuditAction" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'APPROVE', 'REJECT', 'SIGN_OFF', 'PRINT', 'EXPORT');
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER', 'ANY');
CREATE TYPE "OrderStatus" AS ENUM ('REGISTERED', 'SAMPLE_COLLECTED', 'ACCESSIONED', 'IN_PROCESS', 'RESULT_ENTERED', 'AUTHORIZED', 'REPORT_DISPATCHED', 'CANCELLED');
CREATE TYPE "SampleStatus" AS ENUM ('PENDING_COLLECTION', 'COLLECTED', 'RECEIVED', 'PROCESSING', 'APPROVED', 'REJECTED', 'RERUN', 'ARCHIVED');
CREATE TYPE "ResultStatus" AS ENUM ('PENDING', 'ENTERED', 'VERIFIED', 'REJECTED');
CREATE TYPE "FlagLevel" AS ENUM ('NORMAL', 'LOW', 'HIGH', 'PANIC_LOW', 'PANIC_HIGH');

CREATE TABLE "roles" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name" "RoleName" NOT NULL UNIQUE,
  "displayName" TEXT NOT NULL,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "permissions" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "roleId" TEXT NOT NULL REFERENCES "roles"("id") ON DELETE CASCADE,
  "module" TEXT NOT NULL,
  "canView" BOOLEAN NOT NULL DEFAULT false,
  "canAdd" BOOLEAN NOT NULL DEFAULT false,
  "canEdit" BOOLEAN NOT NULL DEFAULT false,
  "canDelete" BOOLEAN NOT NULL DEFAULT false,
  "canApprove" BOOLEAN NOT NULL DEFAULT false,
  UNIQUE ("roleId", "module")
);

CREATE TABLE "categories" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT UNIQUE,
  "name" TEXT NOT NULL UNIQUE,
  "type" TEXT,
  "parentId" TEXT,
  "colorCode" TEXT,
  "displayOrder" INTEGER NOT NULL DEFAULT 0,
  "allowGrouping" BOOLEAN NOT NULL DEFAULT false,
  "showInReport" BOOLEAN NOT NULL DEFAULT true,
  "description" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "departments" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "shortName" TEXT,
  "categoryId" TEXT REFERENCES "categories"("id"),
  "headOfDeptId" TEXT,
  "parentDeptId" TEXT,
  "location" TEXT,
  "extensionNumber" TEXT,
  "email" TEXT,
  "allowTestEntry" BOOLEAN NOT NULL DEFAULT true,
  "requireApproval" BOOLEAN NOT NULL DEFAULT false,
  "description" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "branches" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "address" TEXT,
  "cityName" TEXT,
  "phone" TEXT,
  "email" TEXT,
  "isHeadOffice" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "employees" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT NOT NULL UNIQUE,
  "title" TEXT,
  "firstName" TEXT NOT NULL,
  "lastName" TEXT,
  "dateOfBirth" TIMESTAMP(3),
  "gender" TEXT,
  "phone" TEXT,
  "email" TEXT,
  "address" TEXT,
  "cityName" TEXT,
  "stateName" TEXT,
  "pinCode" TEXT,
  "bloodGroup" TEXT,
  "departmentId" TEXT REFERENCES "departments"("id"),
  "designation" TEXT,
  "branchId" TEXT REFERENCES "branches"("id"),
  "reportingManagerId" TEXT,
  "dateOfJoining" TIMESTAMP(3),
  "employeeType" TEXT,
  "qualification" TEXT,
  "experienceYears" NUMERIC(4, 1),
  "panNumber" TEXT,
  "aadharNumber" TEXT,
  "profilePhotoUrl" TEXT,
  "signatureUrl" TEXT,
  "resumeUrl" TEXT,
  "idProofUrl" TEXT,
  "addressProofUrl" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "users" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "username" TEXT NOT NULL UNIQUE,
  "email" TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "phone" TEXT,
  "roleId" TEXT NOT NULL REFERENCES "roles"("id"),
  "branchId" TEXT REFERENCES "branches"("id"),
  "employeeId" TEXT UNIQUE REFERENCES "employees"("id"),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "lastLoginAt" TIMESTAMP(3),
  "mustResetPassword" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "audit_logs" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId" TEXT REFERENCES "users"("id"),
  "action" "AuditAction" NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT,
  "previousValue" JSONB,
  "newValue" JSONB,
  "reason" TEXT,
  "ipAddress" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs" ("entityType", "entityId");
CREATE INDEX "audit_logs_userId_idx" ON "audit_logs" ("userId");

CREATE TABLE "countries" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT UNIQUE,
  "name" TEXT NOT NULL UNIQUE,
  "isoCode" TEXT UNIQUE,
  "phoneCode" TEXT,
  "currencyCode" TEXT,
  "currencySymbol" TEXT,
  "nationality" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "states" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name" TEXT NOT NULL,
  "code" TEXT,
  "stateType" TEXT,
  "capitalCity" TEXT,
  "countryId" TEXT NOT NULL REFERENCES "countries"("id"),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("name", "countryId")
);

CREATE TABLE "cities" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name" TEXT NOT NULL,
  "code" TEXT,
  "cityType" TEXT,
  "pinCode" TEXT,
  "stdCode" TEXT,
  "population" INTEGER,
  "stateId" TEXT NOT NULL REFERENCES "states"("id"),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("name", "stateId")
);

CREATE TABLE "areas" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name" TEXT NOT NULL,
  "code" TEXT,
  "pinCode" TEXT,
  "landmark" TEXT,
  "cityId" TEXT NOT NULL REFERENCES "cities"("id"),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("name", "cityId")
);

CREATE TABLE "titles" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name" TEXT NOT NULL UNIQUE,
  "gender" TEXT,
  "description" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "degrees" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT UNIQUE,
  "name" TEXT NOT NULL UNIQUE,
  "degreeType" TEXT,
  "description" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "doctors" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT NOT NULL UNIQUE,
  "title" TEXT,
  "firstName" TEXT NOT NULL,
  "lastName" TEXT,
  "degreeId" TEXT REFERENCES "degrees"("id"),
  "specialization" TEXT,
  "regNumber" TEXT,
  "regCouncil" TEXT,
  "phone" TEXT,
  "email" TEXT,
  "address" TEXT,
  "clinicName" TEXT,
  "signatureUrl" TEXT,
  "commissionPct" NUMERIC(5, 2),
  "isConsultant" BOOLEAN NOT NULL DEFAULT false,
  "isPathologist" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "referred_by" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT UNIQUE,
  "name" TEXT NOT NULL,
  "type" TEXT,
  "contactPerson" TEXT,
  "phone" TEXT,
  "email" TEXT,
  "address" TEXT,
  "commissionPct" NUMERIC(5, 2),
  "validFrom" TIMESTAMP(3),
  "validTo" TIMESTAMP(3),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "phlebotomists" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT NOT NULL UNIQUE,
  "employeeId" TEXT,
  "fullName" TEXT NOT NULL,
  "phone" TEXT,
  "email" TEXT,
  "branchId" TEXT REFERENCES "branches"("id"),
  "vehicleNumber" TEXT,
  "certification" TEXT,
  "certificationBody" TEXT,
  "certificationDate" TIMESTAMP(3),
  "certificationExpiry" TIMESTAMP(3),
  "trainingCompleted" TIMESTAMP(3),
  "experienceYears" NUMERIC(4, 1),
  "shiftTiming" TEXT,
  "collectionArea" TEXT,
  "zone" TEXT,
  "maxDailyCollections" INTEGER,
  "emergencyContact" TEXT,
  "bloodGroup" TEXT,
  "specialSkills" TEXT,
  "notes" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "specimens" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "shortName" TEXT,
  "specimenType" TEXT,
  "containerType" TEXT,
  "color" TEXT,
  "volumeRequiredMl" NUMERIC(8, 2),
  "minVolumeMl" NUMERIC(8, 2),
  "maxVolumeMl" NUMERIC(8, 2),
  "description" TEXT,
  "barcodePrefix" TEXT,
  "barcodeSuffix" TEXT,
  "barcodeFormat" TEXT,
  "nameToBePrinted" TEXT,
  "printNameInReport" BOOLEAN NOT NULL DEFAULT true,
  "orderOfDraw" INTEGER,
  "barcodeType" TEXT,
  "labelSize" TEXT,
  "autoPrintLabel" BOOLEAN NOT NULL DEFAULT false,
  "labelInstructions" TEXT,
  "centrifugationRequired" BOOLEAN NOT NULL DEFAULT false,
  "centrifugationTimeMin" INTEGER,
  "centrifugationSpeedRpm" INTEGER,
  "storageTemperature" TEXT,
  "stabilityDuration" TEXT,
  "stabilityAtRoomTemp" TEXT,
  "collectionInstructions" TEXT,
  "specialHandling" TEXT,
  "rejectCriteria" TEXT,
  "requiresFasting" BOOLEAN NOT NULL DEFAULT false,
  "fastingHours" INTEGER,
  "requiresTiming" BOOLEAN NOT NULL DEFAULT false,
  "hazardousMaterial" BOOLEAN NOT NULL DEFAULT false,
  "biohazardLevel" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "units" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT UNIQUE,
  "name" TEXT NOT NULL UNIQUE,
  "symbol" TEXT,
  "alternateSymbol" TEXT,
  "category" TEXT,
  "siUnit" TEXT,
  "conversionFactor" NUMERIC(18, 8),
  "conversionFormula" TEXT,
  "decimalPlaces" INTEGER NOT NULL DEFAULT 2,
  "prefix" TEXT,
  "suffix" TEXT,
  "description" TEXT,
  "usageExample" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "testing_methods" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT UNIQUE,
  "name" TEXT NOT NULL UNIQUE,
  "shortName" TEXT,
  "category" TEXT,
  "methodType" TEXT,
  "principle" TEXT,
  "technology" TEXT,
  "equipmentRequired" TEXT,
  "reagentsRequired" TEXT,
  "calibrationRequired" BOOLEAN NOT NULL DEFAULT false,
  "qcFrequency" TEXT,
  "sampleStability" TEXT,
  "turnaroundTime" TEXT,
  "precisionCV" TEXT,
  "sensitivity" TEXT,
  "specificity" TEXT,
  "referenceRange" TEXT,
  "interferingSubstances" TEXT,
  "limitations" TEXT,
  "validationStatus" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "instruments" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "manufacturer" TEXT,
  "model" TEXT,
  "serialNumber" TEXT,
  "departmentId" TEXT REFERENCES "departments"("id"),
  "location" TEXT,
  "installationDate" TIMESTAMP(3),
  "warrantyExpiry" TIMESTAMP(3),
  "assetNumber" TEXT,
  "purchaseCost" NUMERIC(12, 2),
  "vendor" TEXT,
  "description" TEXT,
  "interfaceProtocol" TEXT,
  "interfaceType" TEXT,
  "connectionType" TEXT,
  "ipAddress" TEXT,
  "port" TEXT,
  "baudRate" TEXT,
  "dataBits" TEXT,
  "softwareVersion" TEXT,
  "firmwareVersion" TEXT,
  "throughputPerHour" INTEGER,
  "reagentCapacity" TEXT,
  "sampleCapacity" TEXT,
  "maintenanceType" TEXT,
  "maintenanceFrequencyDays" INTEGER,
  "lastMaintenance" TIMESTAMP(3),
  "nextMaintenance" TIMESTAMP(3),
  "serviceEngineer" TEXT,
  "serviceContact" TEXT,
  "maintenanceNotes" TEXT,
  "calibrationType" TEXT,
  "calibrationFrequencyDays" INTEGER,
  "lastCalibration" TIMESTAMP(3),
  "nextCalibration" TIMESTAMP(3),
  "calibratorLot" TEXT,
  "calibratorExpiry" TIMESTAMP(3),
  "alertBeforeDays" INTEGER,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "nabl_master" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "certificateNumber" TEXT NOT NULL UNIQUE,
  "scopeCode" TEXT,
  "testCode" TEXT,
  "parameterName" TEXT NOT NULL,
  "departmentId" TEXT,
  "testingMethodName" TEXT,
  "principle" TEXT,
  "issueDate" TIMESTAMP(3),
  "expiryDate" TIMESTAMP(3),
  "lastAuditDate" TIMESTAMP(3),
  "nextAuditDate" TIMESTAMP(3),
  "scopeDescription" TEXT,
  "alertBeforeDays" INTEGER,
  "rangeTested" TEXT,
  "uncertaintyPct" TEXT,
  "cmcBest" TEXT,
  "calibrationFrequency" TEXT,
  "accreditedRangeLow" NUMERIC(12, 4),
  "accreditedRangeHigh" NUMERIC(12, 4),
  "validationReportUrl" TEXT,
  "nablCertificateUrl" TEXT,
  "scopeDocumentUrl" TEXT,
  "auditReportUrl" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "test_groups" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "shortName" TEXT,
  "departmentId" TEXT REFERENCES "departments"("id"),
  "category" TEXT,
  "groupType" TEXT,
  "individualPrice" NUMERIC(10, 2),
  "groupPrice" NUMERIC(10, 2) NOT NULL,
  "discountPct" NUMERIC(5, 2),
  "description" TEXT,
  "clinicalUse" TEXT,
  "primarySpecimenId" TEXT,
  "totalVolumeRequired" TEXT,
  "collectionInstructions" TEXT,
  "specimenHandling" TEXT,
  "requiresFasting" BOOLEAN NOT NULL DEFAULT false,
  "fastingHours" INTEGER,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "panels" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "shortName" TEXT,
  "panelType" TEXT,
  "targetAudience" TEXT,
  "departmentId" TEXT REFERENCES "departments"("id"),
  "price" NUMERIC(10, 2) NOT NULL,
  "discountPct" NUMERIC(5, 2),
  "barcodeText" TEXT,
  "description" TEXT,
  "gender" TEXT DEFAULT 'BOTH',
  "tatRegular" TEXT,
  "tatStat" TEXT,
  "statChargeAmount" NUMERIC(10, 2),
  "statAvailable" BOOLEAN NOT NULL DEFAULT false,
  "homeCollection" BOOLEAN NOT NULL DEFAULT true,
  "isPopular" BOOLEAN NOT NULL DEFAULT false,
  "packageImageUrl" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "tests" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "shortName" TEXT,
  "printName" TEXT,
  "categoryId" TEXT REFERENCES "categories"("id"),
  "testGroupId" TEXT REFERENCES "test_groups"("id"),
  "specimenId" TEXT REFERENCES "specimens"("id"),
  "methodId" TEXT REFERENCES "testing_methods"("id"),
  "instrumentId" TEXT REFERENCES "instruments"("id"),
  "branchId" TEXT,
  "sampleVolume" TEXT,
  "price" NUMERIC(10, 2) NOT NULL,
  "outsourcePrice" NUMERIC(10, 2),
  "urgentPrice" NUMERIC(10, 2),
  "homeCollectionPrice" NUMERIC(10, 2),
  "tatHours" INTEGER NOT NULL DEFAULT 24,
  "urgentTatHours" INTEGER,
  "resultType" TEXT,
  "decimalPlaces" INTEGER NOT NULL DEFAULT 2,
  "defaultValue" TEXT,
  "autoCalcFormula" TEXT,
  "alphanumericValues" TEXT,
  "abnormalValues" TEXT,
  "channel" INTEGER,
  "enableDeltaCheck" BOOLEAN NOT NULL DEFAULT false,
  "deltaPctThreshold" NUMERIC(6, 2),
  "deltaAbsThreshold" NUMERIC(12, 4),
  "deltaCheckPeriodDays" INTEGER,
  "interpretationForReport" TEXT,
  "clinicalDescription" TEXT,
  "patientInstructions" TEXT,
  "sendSms" BOOLEAN NOT NULL DEFAULT false,
  "smsTemplate" TEXT,
  "sendEmail" BOOLEAN NOT NULL DEFAULT false,
  "emailSubject" TEXT,
  "displayOrder" INTEGER NOT NULL DEFAULT 0,
  "printSequence" INTEGER NOT NULL DEFAULT 0,
  "reportFormat" TEXT,
  "isPanicEnabled" BOOLEAN NOT NULL DEFAULT false,
  "isAvailable" BOOLEAN NOT NULL DEFAULT true,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "panel_tests" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "panelId" TEXT NOT NULL REFERENCES "panels"("id") ON DELETE CASCADE,
  "testId" TEXT NOT NULL REFERENCES "tests"("id"),
  UNIQUE ("panelId", "testId")
);

CREATE TABLE "test_parameters" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "testId" TEXT NOT NULL REFERENCES "tests"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "code" TEXT,
  "unitId" TEXT REFERENCES "units"("id"),
  "displayOrder" INTEGER NOT NULL DEFAULT 0,
  "decimalPlaces" INTEGER NOT NULL DEFAULT 2,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "reference_ranges" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "testParameterId" TEXT NOT NULL REFERENCES "test_parameters"("id") ON DELETE CASCADE,
  "gender" "Gender" NOT NULL DEFAULT 'ANY',
  "ageMinYears" INTEGER NOT NULL DEFAULT 0,
  "ageMaxYears" INTEGER NOT NULL DEFAULT 120,
  "lowValue" NUMERIC(12, 4),
  "highValue" NUMERIC(12, 4),
  "panicLow" NUMERIC(12, 4),
  "panicHigh" NUMERIC(12, 4),
  "textRange" TEXT
);

CREATE TABLE "payment_modes" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name" TEXT NOT NULL UNIQUE,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "banks" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT UNIQUE,
  "name" TEXT NOT NULL,
  "branch" TEXT,
  "branchAddress" TEXT,
  "ifscCode" TEXT,
  "micrCode" TEXT,
  "swiftCode" TEXT,
  "accountNumber" TEXT,
  "accountName" TEXT,
  "accountType" TEXT,
  "contactPerson" TEXT,
  "contactNumber" TEXT,
  "email" TEXT,
  "openingBalance" NUMERIC(14, 2),
  "paymentGateway" TEXT,
  "merchantId" TEXT,
  "allowOnlinePayment" BOOLEAN NOT NULL DEFAULT false,
  "isPrimaryAccount" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "b2b_classifications" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT UNIQUE,
  "name" TEXT NOT NULL UNIQUE,
  "shortName" TEXT,
  "classificationType" TEXT,
  "parentId" TEXT,
  "defaultDiscountPct" NUMERIC(5, 2) NOT NULL DEFAULT 0,
  "minDiscountPct" NUMERIC(5, 2),
  "maxDiscountPct" NUMERIC(5, 2),
  "creditDays" INTEGER,
  "creditLimit" NUMERIC(14, 2),
  "paymentTerms" TEXT,
  "billingFrequency" TEXT,
  "priorityLevel" TEXT,
  "allowCredit" BOOLEAN NOT NULL DEFAULT false,
  "autoApproveTests" BOOLEAN NOT NULL DEFAULT false,
  "requireApproval" BOOLEAN NOT NULL DEFAULT false,
  "sendInvoiceAuto" BOOLEAN NOT NULL DEFAULT false,
  "description" TEXT,
  "specialTerms" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "b2b_clients" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "code" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "classificationId" TEXT REFERENCES "b2b_classifications"("id"),
  "contactPerson" TEXT,
  "phone" TEXT,
  "email" TEXT,
  "creditLimit" NUMERIC(12, 2),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "b2c_profiles" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name" TEXT NOT NULL UNIQUE,
  "discountPct" NUMERIC(5, 2) NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "sms_config" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "provider" TEXT NOT NULL,
  "apiKey" TEXT,
  "senderId" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "email_config" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "smtpHost" TEXT,
  "smtpPort" INTEGER,
  "fromEmail" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "WhatsAppConfig" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "provider" TEXT NOT NULL,
  "apiKey" TEXT,
  "businessNumber" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "message_templates" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "channel" TEXT NOT NULL,
  "event" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "smsConfigId" TEXT REFERENCES "sms_config"("id"),
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "BarcodeConfig" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "prefix" TEXT NOT NULL DEFAULT 'SH',
  "startingSeq" INTEGER NOT NULL DEFAULT 100000,
  "labelWidthMm" INTEGER NOT NULL DEFAULT 50,
  "labelHeightMm" INTEGER NOT NULL DEFAULT 25,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "report_templates" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name" TEXT NOT NULL,
  "branchId" TEXT,
  "headerHtml" TEXT,
  "footerHtml" TEXT,
  "logoUrl" TEXT,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "patients" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "patientCode" TEXT NOT NULL UNIQUE,
  "titleName" TEXT,
  "firstName" TEXT NOT NULL,
  "lastName" TEXT,
  "gender" "Gender" NOT NULL,
  "dateOfBirth" TIMESTAMP(3),
  "ageYears" INTEGER,
  "phone" TEXT,
  "email" TEXT,
  "address" TEXT,
  "areaName" TEXT,
  "cityName" TEXT,
  "branchId" TEXT REFERENCES "branches"("id"),
  "emergencyContact" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "patients_phone_idx" ON "patients" ("phone");

CREATE TABLE "orders" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "orderNumber" TEXT NOT NULL UNIQUE,
  "patientId" TEXT NOT NULL REFERENCES "patients"("id"),
  "branchId" TEXT NOT NULL REFERENCES "branches"("id"),
  "doctorId" TEXT REFERENCES "doctors"("id"),
  "referredById" TEXT REFERENCES "referred_by"("id"),
  "b2bClientId" TEXT REFERENCES "b2b_clients"("id"),
  "status" "OrderStatus" NOT NULL DEFAULT 'REGISTERED',
  "registeredById" TEXT NOT NULL,
  "isUrgent" BOOLEAN NOT NULL DEFAULT false,
  "totalAmount" NUMERIC(12, 2) NOT NULL,
  "discountAmount" NUMERIC(12, 2) NOT NULL DEFAULT 0,
  "paidAmount" NUMERIC(12, 2) NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "order_items" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "orderId" TEXT NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
  "testId" TEXT REFERENCES "tests"("id"),
  "panelId" TEXT REFERENCES "panels"("id"),
  "price" NUMERIC(10, 2) NOT NULL
);

CREATE TABLE "payments" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "orderId" TEXT NOT NULL REFERENCES "orders"("id"),
  "amount" NUMERIC(12, 2) NOT NULL,
  "paymentModeId" TEXT NOT NULL REFERENCES "payment_modes"("id"),
  "referenceNumber" TEXT,
  "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "samples" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "barcode" TEXT NOT NULL UNIQUE,
  "orderId" TEXT NOT NULL REFERENCES "orders"("id"),
  "specimenId" TEXT,
  "status" "SampleStatus" NOT NULL DEFAULT 'PENDING_COLLECTION',
  "collectedById" TEXT,
  "collectedAt" TIMESTAMP(3),
  "phlebotomistId" TEXT REFERENCES "phlebotomists"("id"),
  "accessionedById" TEXT,
  "accessionedAt" TIMESTAMP(3),
  "storageLocation" TEXT,
  "rejectionReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "chain_of_custody_logs" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "sampleId" TEXT NOT NULL REFERENCES "samples"("id") ON DELETE CASCADE,
  "event" TEXT NOT NULL,
  "location" TEXT,
  "handledBy" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "test_results" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "sampleId" TEXT NOT NULL REFERENCES "samples"("id"),
  "testId" TEXT NOT NULL REFERENCES "tests"("id"),
  "status" "ResultStatus" NOT NULL DEFAULT 'PENDING',
  "enteredById" TEXT,
  "enteredAt" TIMESTAMP(3),
  "verifiedById" TEXT,
  "verifiedAt" TIMESTAMP(3),
  "isLocked" BOOLEAN NOT NULL DEFAULT false,
  "lockedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("sampleId", "testId")
);

CREATE TABLE "result_values" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "testResultId" TEXT NOT NULL REFERENCES "test_results"("id") ON DELETE CASCADE,
  "testParameterId" TEXT NOT NULL REFERENCES "test_parameters"("id"),
  "numericValue" NUMERIC(12, 4),
  "textValue" TEXT,
  "flag" "FlagLevel" NOT NULL DEFAULT 'NORMAL',
  "panicComment" TEXT,
  "instrumentRaw" JSONB,
  "enteredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "sample_authorizations" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "orderId" TEXT NOT NULL UNIQUE REFERENCES "orders"("id"),
  "authorizedById" TEXT NOT NULL,
  "signatureUrl" TEXT,
  "remarks" TEXT,
  "authorizedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "report_prints" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "authorizationId" TEXT NOT NULL REFERENCES "sample_authorizations"("id"),
  "pdfUrl" TEXT,
  "dispatchMethod" TEXT,
  "dispatchedTo" TEXT,
  "printedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ═══════════════════════════════════════════════════════════════
-- Seed data — roles, a head-office branch, default permissions,
-- and the admin login (username: admin / password: admin123)
-- ═══════════════════════════════════════════════════════════════

INSERT INTO "roles" ("name", "displayName", "description") VALUES
  ('SYSTEM_ADMIN', 'System Admin', 'Full system access'),
  ('LAB_TECHNOLOGIST', 'Lab Technologist', 'Sample handling & result entry'),
  ('PATHOLOGIST', 'Pathologist / Lab Director', 'Result verification & report sign-off'),
  ('FRONT_DESK', 'Front Desk / Receptionist', 'Patient registration & billing'),
  ('SAMPLE_COLLECTOR', 'Sample Collector', 'Field/OPD sample collection')
ON CONFLICT ("name") DO NOTHING;

INSERT INTO "branches" ("code", "name", "address", "cityName", "phone", "email", "isHeadOffice") VALUES
  ('HO', 'Shayona Diagnostics — Head Office', 'SG Highway, Ahmedabad, Gujarat', 'Ahmedabad', '079-40000000', 'info@shayonalims.local', true)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "users" ("username", "email", "passwordHash", "fullName", "roleId", "branchId")
SELECT
  'admin',
  'admin@shayonalims.local',
  '$2b$10$uCU.JXSz5DGH/YSqZPcLE.pz9peLi6yst5zBBiPXji7S2oAqkuo4y',
  'System Administrator',
  (SELECT "id" FROM "roles" WHERE "name" = 'SYSTEM_ADMIN'),
  (SELECT "id" FROM "branches" WHERE "code" = 'HO')
ON CONFLICT ("username") DO NOTHING;

INSERT INTO "permissions" ("roleId", "module", "canView", "canAdd", "canEdit", "canDelete", "canApprove")
SELECT r."id", m.module, m."canView", m."canAdd", m."canEdit", false, m."canApprove"
FROM "roles" r
CROSS JOIN LATERAL (
  VALUES
    ('LAB_TECHNOLOGIST', 'patients', true, false, false, false),
    ('LAB_TECHNOLOGIST', 'sample_collection', true, true, true, false),
    ('LAB_TECHNOLOGIST', 'sample_accessioning', true, true, true, false),
    ('LAB_TECHNOLOGIST', 'result_entry', true, true, true, false),
    ('LAB_TECHNOLOGIST', 'masters', true, false, false, false),
    ('PATHOLOGIST', 'patients', true, false, false, false),
    ('PATHOLOGIST', 'result_entry', true, false, true, true),
    ('PATHOLOGIST', 'authorization', true, true, false, true),
    ('PATHOLOGIST', 'masters', true, false, false, false),
    ('FRONT_DESK', 'patients', true, true, true, false),
    ('FRONT_DESK', 'sample_registration', true, true, true, false),
    ('FRONT_DESK', 'billing', true, true, false, false),
    ('FRONT_DESK', 'masters', true, false, false, false),
    ('SAMPLE_COLLECTOR', 'sample_collection', true, true, true, false),
    ('SAMPLE_COLLECTOR', 'patients', true, false, false, false)
) AS m(roleName, module, "canView", "canAdd", "canEdit", "canApprove")
WHERE r."name"::text = m.roleName
ON CONFLICT ("roleId", "module") DO NOTHING;

INSERT INTO "BarcodeConfig" ("prefix", "startingSeq", "labelWidthMm", "labelHeightMm") VALUES
  ('SH', 100000, 50, 25);

INSERT INTO "payment_modes" ("name") VALUES ('Cash'), ('Card'), ('UPI'), ('Insurance'), ('Net Banking')
ON CONFLICT ("name") DO NOTHING;

-- Done. Log in at your app's /login with username "admin" / password "admin123".
