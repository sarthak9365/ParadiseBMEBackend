import prisma from '../config/database';

export class BranchService {
  /**
   * Create a new branch
   */
  static async createBranch(data: {
    hospitalId: string;
    name: string;
    address?: string;
    contactEmail?: string;
    contactPhone?: string;
  }) {
    try {
      // Verify hospital exists
      const hospital = await prisma.hospital.findUnique({
        where: { id: data.hospitalId, isActive: true }
      });

      if (!hospital) {
        throw new Error('Hospital not found.');
      }

      // Check if branch with same name exists in this hospital
      const existing = await prisma.branch.findFirst({
        where: {
          hospitalId: data.hospitalId,
          name: data.name,
          isActive: true
        }
      });

      if (existing) {
        throw new Error('Branch with this name already exists in this hospital.');
      }

      const branch = await prisma.branch.create({
        data: {
          hospitalId: data.hospitalId,
          name: data.name,
          address: data.address,
          contactEmail: data.contactEmail,
          contactPhone: data.contactPhone
        },
        include: {
          hospital: {
            select: {
              id: true,
              name: true
            }
          },
          _count: {
            select: { assets: true }
          }
        }
      });

      return { success: true, data: branch };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to create branch.' };
    }
  }

  /**
   * Get branches by hospital ID
   */
  static async getBranchesByHospital(hospitalId: string, options: {
    page?: number;
    limit?: number;
    search?: string;
  }) {
    try {
      const page = options.page || 1;
      const limit = options.limit || 10;
      const skip = (page - 1) * limit;
      const search = options.search?.toLowerCase() || '';

      const where = {
        hospitalId,
        isActive: true,
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { address: { contains: search, mode: 'insensitive' as const } }
          ]
        })
      };

      const [branches, total] = await Promise.all([
        prisma.branch.findMany({
          where,
          skip,
          take: limit,
          include: {
            _count: {
              select: { assets: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        }),
        prisma.branch.count({ where })
      ]);

      return {
        success: true,
        data: branches,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to fetch branches.' };
    }
  }

  /**
   * Get branch by ID
   */
  static async getBranchById(id: string) {
    try {
      const branch = await prisma.branch.findUnique({
        where: { id, isActive: true },
        include: {
          hospital: {
            select: {
              id: true,
              name: true
            }
          },
          _count: {
            select: { assets: true }
          }
        }
      });

      if (!branch) {
        return { success: false, message: 'Branch not found.' };
      }

      return { success: true, data: branch };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to fetch branch.' };
    }
  }

  /**
   * Update branch
   */
  static async updateBranch(id: string, data: {
    name?: string;
    address?: string;
    contactEmail?: string;
    contactPhone?: string;
  }) {
    try {
      const branch = await prisma.branch.update({
        where: { id },
        data,
        include: {
          hospital: {
            select: {
              id: true,
              name: true
            }
          }
        }
      });

      return { success: true, data: branch };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to update branch.' };
    }
  }

  /**
   * Soft delete branch
   */
  static async deleteBranch(id: string) {
    try {
      await prisma.branch.update({
        where: { id },
        data: { isActive: false }
      });

      return { success: true, message: 'Branch deleted successfully.' };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to delete branch.' };
    }
  }

  /**
   * Get multiple branches by IDs (for filtering)
   */
  static async getBranchesByIds(branchIds: string[]) {
    try {
      const branches = await prisma.branch.findMany({
        where: {
          id: { in: branchIds },
          isActive: true
        },
        include: {
          hospital: {
            select: {
              id: true,
              name: true
            }
          },
          _count: {
            select: { assets: true }
          }
        }
      });

      return { success: true, data: branches };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to fetch branches.' };
    }
  }
}

