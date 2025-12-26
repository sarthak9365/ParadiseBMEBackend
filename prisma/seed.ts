import { PrismaClient, UserRole, SubscriptionStatus, ChangeType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // ✅ Clean DB in correct dependency order
  await prisma.assetHistory.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.userBranchAccess.deleteMany();
  await prisma.oTP.deleteMany(); // Prisma model OTP becomes prisma.oTP in TS
  await prisma.branch.deleteMany();
  await prisma.hospital.deleteMany();
  await prisma.user.deleteMany();

  // =========================
  // Create Hospital + Branches
  // =========================
  const hospital = await prisma.hospital.create({
    data: {
      name: 'Paradise Test Hospital',
      address: 'Sector 10, Noida, UP',
      contactEmail: 'info@paradisehospital.com',
      contactPhone: '9999999999',
      logo: null,
      isActive: true,
    },
  });

  const branch1 = await prisma.branch.create({
    data: {
      hospitalId: hospital.id,
      name: 'Main Branch',
      address: 'Noida',
      contactEmail: 'main@paradisehospital.com',
      contactPhone: '8888888888',
      isActive: true,
    },
  });

  const branch2 = await prisma.branch.create({
    data: {
      hospitalId: hospital.id,
      name: 'Secondary Branch',
      address: 'Greater Noida',
      contactEmail: 'secondary@paradisehospital.com',
      contactPhone: '7777777777',
      isActive: true,
    },
  });

  // ==============
  // Create Users
  // ==============
  const paradiseAdmin = await prisma.user.create({
    data: {
      email: 'admin@paradisebme.com',
      firstName: 'Paradise',
      lastName: 'Admin',
      role: UserRole.PARADISE_ADMIN,
      isActive: true,
    },
  });

  const gm = await prisma.user.create({
    data: {
      email: 'gm@hospital.com',
      firstName: 'General',
      lastName: 'Manager',
      role: UserRole.GENERAL_MANAGER,
      isActive: true,
    },
  });

  const hod = await prisma.user.create({
    data: {
      email: 'hod@hospital.com',
      firstName: 'Head',
      lastName: 'Department',
      role: UserRole.HOD,
      isActive: true,
    },
  });

  const am = await prisma.user.create({
    data: {
      email: 'am@hospital.com',
      firstName: 'Assistant',
      lastName: 'Manager',
      role: UserRole.ASSISTANT_MANAGER,
      isActive: true,
    },
  });

  const bme = await prisma.user.create({
    data: {
      email: 'bme@hospital.com',
      firstName: 'Biomedical',
      lastName: 'Engineer',
      role: UserRole.BIOMEDICAL_ENGINEER,
      isActive: true,
    },
  });

  // ============================
  // Access Control (IMPORTANT)
  // UserBranchAccess.role is required
  // branchId = null => hospital-wide access
  // ============================

  // GM -> hospital-wide
  await prisma.userBranchAccess.create({
    data: {
      userId: gm.id,
      hospitalId: hospital.id,
      branchId: null,
      role: UserRole.GENERAL_MANAGER,
    },
  });

  // HOD -> only branch1
  await prisma.userBranchAccess.create({
    data: {
      userId: hod.id,
      hospitalId: hospital.id,
      branchId: branch1.id,
      role: UserRole.HOD,
    },
  });

  // AM -> both branches (two rows)
  await prisma.userBranchAccess.createMany({
    data: [
      {
        userId: am.id,
        hospitalId: hospital.id,
        branchId: branch1.id,
        role: UserRole.ASSISTANT_MANAGER,
      },
      {
        userId: am.id,
        hospitalId: hospital.id,
        branchId: branch2.id,
        role: UserRole.ASSISTANT_MANAGER,
      },
    ],
  });

  // BME -> only branch1
  await prisma.userBranchAccess.create({
    data: {
      userId: bme.id,
      hospitalId: hospital.id,
      branchId: branch1.id,
      role: UserRole.BIOMEDICAL_ENGINEER,
    },
  });

  // ==============
  // Create Assets
  // ==============
  const asset1 = await prisma.asset.create({
    data: {
      branchId: branch1.id,
      category: 'Diagnostic Equipment',
      machineName: 'ECG Machine',
      model: 'ECG-1000',
      serialNumber: 'ECG-2025-0001',
      installationDate: new Date('2025-01-15'),
      subscriptionStatus: SubscriptionStatus.TRIAL,
      subscriptionVersion: '2.0',
    },
  });

  const asset2 = await prisma.asset.create({
    data: {
      branchId: branch1.id,
      category: 'Radiology Equipment',
      machineName: 'X-Ray Machine',
      model: 'XR-500',
      serialNumber: 'XR-2025-0002',
      installationDate: new Date('2025-02-01'),
      subscriptionStatus: SubscriptionStatus.ACTIVE,
      subscriptionVersion: '2.0',
      lastPMSDate: new Date('2025-11-01'),
      nextPMSDate: new Date('2026-01-10'),
      lastCalibrationDate: new Date('2025-10-10'),
      nextCalibrationDate: new Date('2026-02-10'),
    },
  });

  // Optional subscription record for asset2
  await prisma.subscription.create({
    data: {
      assetId: asset2.id,
      status: SubscriptionStatus.ACTIVE,
      version: '2.0',
      startDate: new Date('2025-11-01'),
      endDate: new Date('2026-11-01'),
      isActive: true,
    },
  });

  // Create one history entry to test UI timeline
  await prisma.assetHistory.create({
    data: {
      assetId: asset2.id,
      fieldName: 'nextPMSDate',
      oldValue: '2025-12-10',
      newValue: '2026-01-10',
      updatedBy: am.id,
      changeType: ChangeType.PMS_UPDATE,
      updatedAt: new Date(),
    },
  });

  console.log('✅ Seed completed');
  console.log('Hospital:', hospital.name, hospital.id);
  console.log('Branches:', branch1.name, branch2.name);
  console.log('Users:', {
    admin: paradiseAdmin.email,
    gm: gm.email,
    hod: hod.email,
    am: am.email,
    bme: bme.email,
  });
  console.log('Assets:', asset1.serialNumber, asset2.serialNumber);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
