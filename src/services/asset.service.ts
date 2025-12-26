import prisma from '../config/database';
import { v4 as uuidv4 } from 'uuid';
import { UserAccessService } from './user-access.service';
import { canBMEEditDates } from '../utils/bme-lock.util';
import { UserRole } from '@prisma/client';

type AccessItem = {
  hospitalId: string;
  branchId?: string | null;
  isHospitalWide: boolean;
};

export class AssetService {
  /**
   * Create a new asset
   */
  static async createAsset(data: {
    branchId: string;
    category: string;
    machineName: string;
    model: string;
    serialNumber: string;
    installationDate?: Date;
  }) {
    try {
      // ✅ findUnique cannot use isActive in where (unless part of unique). So do findUnique then check.
      const branch = await prisma.branch.findUnique({
        where: { id: data.branchId },
        select: { id: true, isActive: true },
      });

      if (!branch || !branch.isActive) {
        throw new Error('Branch not found.');
      }

      // Check for duplicate serial number in branch
      const existing = await prisma.asset.findFirst({
        where: {
          branchId: data.branchId,
          serialNumber: data.serialNumber,
        },
        select: { id: true },
      });

      if (existing) {
        throw new Error('Asset with this serial number already exists in this branch.');
      }

      // Generate QR code
      const qrCode = uuidv4().substring(0, 8).toUpperCase();

      const asset = await prisma.asset.create({
        data: {
          ...data,
          qrCode,
          subscriptionStatus: 'TRIAL',
        },
        include: {
          branch: {
            include: {
              hospital: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });

      return { success: true, data: asset };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to create asset.' };
    }
  }

  /**
   * Resolve accessible branches from accessList (preferred),
   * fallback to DB-based access if needed.
   */
  private static async resolveAccessibleBranchIds(params: {
    userId?: string;
    userRole?: UserRole | string;
    accessList?: AccessItem[];
  }): Promise<string[]> {
    const role = String(params.userRole || '');

    // Admin => all branches
    if (role === 'PARADISE_ADMIN') {
      const allBranches = await prisma.branch.findMany({
        where: { isActive: true },
        select: { id: true },
      });
      return allBranches.map(b => b.id);
    }

    // ✅ If accessList exists (coming from authMiddleware), use it (best)
    if (params.accessList && Array.isArray(params.accessList)) {
      const explicitBranchIds = params.accessList
        .filter(a => !!a.branchId)
        .map(a => a.branchId as string);

      const hospitalWideHospitalIds = params.accessList
        .filter(a => a.isHospitalWide && !a.branchId)
        .map(a => a.hospitalId);

      const hospitalWideBranchIds = hospitalWideHospitalIds.length
        ? (await prisma.branch.findMany({
            where: { hospitalId: { in: hospitalWideHospitalIds }, isActive: true },
            select: { id: true },
          })).map(b => b.id)
        : [];

      return Array.from(new Set([...explicitBranchIds, ...hospitalWideBranchIds]));
    }

    // Fallback: compute from DB using your existing service (if userId+role available)
    if (params.userId && params.userRole) {
      return await UserAccessService.getAccessibleBranchIds(params.userId, String(params.userRole));
    }

    return [];
  }

  /**
   * Get assets with filters (supports hospital/branch filtering)
   * Respects user's access permissions
   */
  static async getAssets(options: {
    page?: number;
    limit?: number;
    search?: string;
    hospitalIds?: string[];
    branchIds?: string[];
    category?: string;
    subscriptionStatus?: string;

    // ✅ Access context
    userId?: string;
    userRole?: UserRole | string;
    accessList?: AccessItem[];
  }) {
    try {
      const page = options.page || 1;
      const limit = options.limit || 10;
      const skip = (page - 1) * limit;
      const search = options.search?.trim() || '';

      const userRole = String(options.userRole || '');

      // Get user's accessible branch IDs (from accessList ideally)
      const accessibleBranchIds = await this.resolveAccessibleBranchIds({
        userId: options.userId,
        userRole: options.userRole,
        accessList: options.accessList,
      });

      // If non-admin and no access => return empty
      if (userRole !== 'PARADISE_ADMIN' && accessibleBranchIds.length === 0) {
        return {
          success: true,
          data: [],
          pagination: { page, limit, total: 0, totalPages: 0 },
        };
      }

      // Build branch relational filter
      const branchFilter: any = {
        isActive: true,
        ...(options.hospitalIds?.length ? { hospitalId: { in: options.hospitalIds } } : {}),
      };

      // If user passes branchIds, restrict them to allowed ones
      if (options.branchIds?.length) {
        if (userRole === 'PARADISE_ADMIN') {
          branchFilter.id = { in: options.branchIds };
        } else {
          const allowedSet = new Set(accessibleBranchIds);
          const intersection = options.branchIds.filter(id => allowedSet.has(id));
          if (intersection.length === 0) {
            return {
              success: true,
              data: [],
              pagination: { page, limit, total: 0, totalPages: 0 },
            };
          }
          branchFilter.id = { in: intersection };
        }
      } else {
        // No explicit branch filter => apply access filter for non-admin
        if (userRole !== 'PARADISE_ADMIN') {
          branchFilter.id = { in: accessibleBranchIds };
        }
      }

      // Build full where clause
      const where: any = {
        branch: branchFilter,
        ...(options.category ? { category: options.category } : {}),
        ...(options.subscriptionStatus ? { subscriptionStatus: options.subscriptionStatus } : {}),
        ...(search
          ? {
              OR: [
                { machineName: { contains: search, mode: 'insensitive' as const } },
                { model: { contains: search, mode: 'insensitive' as const } },
                { serialNumber: { contains: search, mode: 'insensitive' as const } },
              ],
            }
          : {}),
      };

      const [assets, total] = await Promise.all([
        prisma.asset.findMany({
          where,
          skip,
          take: limit,
          include: {
            branch: {
              include: {
                hospital: {
                  select: { id: true, name: true },
                },
              },
            },
            subscription: true,
            _count: { select: { history: true } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.asset.count({ where }),
      ]);

      return {
        success: true,
        data: assets,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to fetch assets.' };
    }
  }

  /**
   * Get asset by ID
   */
  static async getAssetById(id: string) {
    try {
      const asset = await prisma.asset.findUnique({
        where: { id },
        include: {
          branch: {
            include: {
              hospital: { select: { id: true, name: true } },
            },
          },
          subscription: true,
          history: {
            include: {
              user: { select: { id: true, email: true, role: true } },
            },
            orderBy: { updatedAt: 'desc' },
            take: 50,
          },
        },
      });

      if (!asset) {
        return { success: false, message: 'Asset not found.' };
      }

      return { success: true, data: asset };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to fetch asset.' };
    }
  }

  /**
   * Update asset with role-based permissions and BME lock logic
   */
  static async updateAsset(id: string, data: any, userId: string, userRole: UserRole | string) {
    try {
      const role = String(userRole || '');

      const asset = await prisma.asset.findUnique({
        where: { id },
        include: { subscription: true },
      });

      if (!asset) throw new Error('Asset not found.');

      const isSubscriptionActive =
        asset.subscriptionStatus === 'ACTIVE' || asset.subscriptionStatus === 'TRIAL';

      // Role-based field permissions
      const restrictedFields = ['category', 'machineName', 'model', 'serialNumber', 'installationDate'];
      const pmsCalFields = ['lastPMSDate', 'nextPMSDate', 'lastCalibrationDate', 'nextCalibrationDate'];
      const serviceFields = [
        'serviceProviderDetail',
        'serviceEngineerName',
        'serviceEngineerContact',
        'applicationEngineerName',
        'applicationEngineerContact',
      ];

      const canEditBasic =
        role === 'PARADISE_ADMIN' ||
        role === 'GENERAL_MANAGER' ||
        role === 'HOD' ||
        role === 'ASSISTANT_MANAGER';

      // Prevent editing restricted fields unless allowed roles
      for (const field of restrictedFields) {
        if (data[field] !== undefined && !canEditBasic) {
          throw new Error(
            `Field ${field} cannot be edited after asset creation. Only Admin/GM/HOD/AM can modify basic fields.`
          );
        }
      }

      // BME-specific restrictions
      if (role === 'BIOMEDICAL_ENGINEER') {
        // BME cannot edit service fields
        for (const field of serviceFields) {
          if (data[field] !== undefined) {
            throw new Error('Biomedical Engineers can only edit PMS and Calibration dates.');
          }
        }

        // BME can only edit if subscription is active
        if (!isSubscriptionActive) {
          throw new Error('PMS and Calibration fields require an active subscription.');
        }

        // Date lock validations
        if (data.nextPMSDate !== undefined) {
          const lockCheck = canBMEEditDates(new Date(data.nextPMSDate));
          if (!lockCheck.canEdit) throw new Error(`PMS date editing: ${lockCheck.message}`);
        }

        if (data.nextCalibrationDate !== undefined) {
          const lockCheck = canBMEEditDates(new Date(data.nextCalibrationDate));
          if (!lockCheck.canEdit) throw new Error(`Calibration date editing: ${lockCheck.message}`);
        }
      }

      // Subscription gating for fields 6-12
      if (!isSubscriptionActive) {
        const subscriptionGatedFields = [...pmsCalFields, ...serviceFields];
        for (const field of subscriptionGatedFields) {
          if (data[field] !== undefined) {
            throw new Error('This field requires an active subscription. Please activate subscription first.');
          }
        }
      }

      const currentAsset = await prisma.asset.findUnique({ where: { id } });

      const updatedAsset = await prisma.asset.update({
        where: { id },
        data,
      });

      // History tracking
      const normalize = (v: any) => {
        if (v === undefined) return undefined;
        if (v === null) return null;
        if (v instanceof Date) return v.toISOString();
        return String(v);
      };

      const historyEntries: any[] = [];
      const fieldsToTrack = [
        'lastPMSDate',
        'nextPMSDate',
        'lastCalibrationDate',
        'nextCalibrationDate',
        'serviceProviderDetail',
        'serviceEngineerName',
        'serviceEngineerContact',
        'applicationEngineerName',
        'applicationEngineerContact',
      ];

      for (const field of fieldsToTrack) {
        if (data[field] === undefined || !currentAsset) continue;

        const oldVal = normalize((currentAsset as any)[field]);
        const newVal = normalize(data[field]);

        if (newVal !== oldVal) {
          let changeType = 'DETAILS_UPDATE';
          if (field.includes('PMS')) changeType = 'PMS_UPDATE';
          if (field.includes('Calibration')) changeType = 'CALIBRATION_UPDATE';

          historyEntries.push({
            assetId: id,
            fieldName: field,
            oldValue: oldVal,
            newValue: newVal,
            updatedBy: userId,
            changeType: changeType as any,
          });
        }
      }

      if (historyEntries.length > 0) {
        await prisma.assetHistory.createMany({ data: historyEntries });
      }

      return { success: true, data: updatedAsset };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to update asset.' };
    }
  }

  /**
   * Delete asset
   * (Schema has no isActive for Asset, so we hard-delete; cascade will remove history/subscription)
   */
  static async deleteAsset(id: string) {
    try {
      await prisma.asset.delete({ where: { id } });
      return { success: true, message: 'Asset deleted successfully.' };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to delete asset.' };
    }
  }

  /**
   * Get assets by branch IDs (for filtering)
   */
  static async getAssetsByBranchIds(
    branchIds: string[],
    options?: {
      page?: number;
      limit?: number;
      search?: string;
    }
  ) {
    try {
      const page = options?.page || 1;
      const limit = options?.limit || 10;
      const skip = (page - 1) * limit;
      const search = options?.search?.trim() || '';

      const where: any = {
        branchId: { in: branchIds },
        ...(search
          ? {
              OR: [
                { machineName: { contains: search, mode: 'insensitive' as const } },
                { model: { contains: search, mode: 'insensitive' as const } },
                { serialNumber: { contains: search, mode: 'insensitive' as const } },
              ],
            }
          : {}),
      };

      const [assets, total] = await Promise.all([
        prisma.asset.findMany({
          where,
          skip,
          take: limit,
          include: {
            branch: {
              include: {
                hospital: { select: { id: true, name: true } },
              },
            },
            subscription: true,
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.asset.count({ where }),
      ]);

      return {
        success: true,
        data: assets,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to fetch assets.' };
    }
  }
}
