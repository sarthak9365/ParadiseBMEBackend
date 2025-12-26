import prisma from '../config/database';

export class UserAccessService {
  /**
   * Grant user access to hospital/branch
   */
  static async grantAccess(data: {
    userId: string;
    hospitalId: string;
    branchId?: string | null; // null = hospital-wide access
    role: string;
  }) {
    try {
      // Verify user exists
      const user = await prisma.user.findUnique({ where: { id: data.userId } });
      if (!user) {
        throw new Error('User not found.');
      }

      // Verify hospital exists
      const hospital = await prisma.hospital.findFirst({
        where: { id: data.hospitalId, isActive: true }
      });
      if (!hospital) {
        throw new Error('Hospital not found.');
      }

      // If branchId provided, verify branch exists
      if (data.branchId) {
        const branch = await prisma.branch.findFirst({
          where: { id: data.branchId, isActive: true }
        });
        if (!branch || branch.hospitalId !== data.hospitalId) {
          throw new Error('Branch not found or does not belong to the hospital.');
        }
      }

      // Check if access already exists
      // Normalize branchId: undefined -> null (null = hospital-wide access)
      const branchId: string | null = data.branchId ?? null;

      // Check if access already exists (use findFirst because branchId can be null)
      const existing = await prisma.userBranchAccess.findFirst({
        where: {
          userId: data.userId,
          hospitalId: data.hospitalId,
          branchId: branchId,
        },
      });
      

      if (existing) {
        // Update existing access
        const access = await prisma.userBranchAccess.update({
          where: { id: existing.id },
          data: { role: data.role as any }
        });
        return { success: true, data: access, message: 'Access updated successfully.' };
      }

      // Create new access
      const access = await prisma.userBranchAccess.create({
        data: {
          userId: data.userId,
          hospitalId: data.hospitalId,
          branchId: branchId,
          role: data.role as any
        },
        include: {
          hospital: {
            select: { id: true, name: true }
          },
          branch: {
            select: { id: true, name: true }
          },
          user: {
            select: { id: true, email: true, firstName: true, lastName: true }
          }
        }
      });

      return { success: true, data: access, message: 'Access granted successfully.' };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to grant access.' };
    }
  }

  /**
   * Revoke user access
   */
  static async revokeAccess(accessId: string) {
    try {
      await prisma.userBranchAccess.delete({
        where: { id: accessId }
      });

      return { success: true, message: 'Access revoked successfully.' };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to revoke access.' };
    }
  }

  /**
   * Get user's access list
   */
  static async getUserAccess(userId: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          branchAccess: {
            include: {
              hospital: {
                select: { id: true, name: true }
              },
              branch: {
                select: { id: true, name: true }
              }
            },
            orderBy: [
              { hospital: { name: 'asc' } },
              { branch: { name: 'asc' } }
            ]
          }
        }
      });

      if (!user) {
        return { success: false, message: 'User not found.' };
      }

      // For Paradise Admin, return all hospitals/branches
      if (user.role === 'PARADISE_ADMIN') {
        const allHospitals = await prisma.hospital.findMany({
          where: { isActive: true },
          include: {
            branches: {
              where: { isActive: true },
              select: { id: true, name: true }
            }
          }
        });

        const adminAccess = allHospitals.flatMap(hospital => [
          {
            id: `admin-${hospital.id}`,
            hospitalId: hospital.id,
            hospitalName: hospital.name,
            branchId: null,
            branchName: null,
            role: 'PARADISE_ADMIN',
          },
          ...hospital.branches.map(branch => ({
            id: `admin-${hospital.id}-${branch.id}`,
            hospitalId: hospital.id,
            hospitalName: hospital.name,
            branchId: branch.id,
            branchName: branch.name,
            role: 'PARADISE_ADMIN',
            isHospitalWide: false
          }))
        ]);

        return { success: true, data: adminAccess };
      }

      const accessList = user.branchAccess.map(access => ({
        id: access.id,
        hospitalId: access.hospitalId,
        hospitalName: access.hospital?.name,
        branchId: access.branchId,
        branchName: access.branch?.name,
        role: access.role,
        isHospitalWide: !access.branchId
      }));

      return { success: true, data: accessList };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to fetch user access.' };
    }
  }

  /**
   * Get accessible branch IDs for a user (for filtering assets)
   */
  static async getAccessibleBranchIds(userId: string, userRole: string): Promise<string[]> {
    try {
      // Paradise Admin has access to all branches
      if (userRole === 'PARADISE_ADMIN') {
        const allBranches = await prisma.branch.findMany({
          where: { isActive: true },
          select: { id: true }
        });
        return allBranches.map(b => b.id);
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          branchAccess: {
            include: {
              hospital: {
                include: {
                  branches: {
                    where: { isActive: true },
                    select: { id: true }
                  }
                }
              },
              branch: {
                select: { id: true }
              }
            }
          }
        }
      });

      if (!user) return [];

      const branchIds = new Set<string>();

      for (const access of user.branchAccess) {
        if (access.branchId) {
          // Specific branch access
          branchIds.add(access.branchId);
        } else {
          // Hospital-wide access - add all branches of that hospital
          if (access.hospital?.branches) {
            access.hospital.branches.forEach((branch: any) => {
              branchIds.add(branch.id);
            });
          }
        }
      }

      return Array.from(branchIds);
    } catch (error: any) {
      console.error('Error getting accessible branches:', error);
      return [];
    }
  }

  /**
   * Check if user has access to a specific branch
   */
  static async hasBranchAccess(userId: string, userRole: string, branchId: string): Promise<boolean> {
    try {
      if (userRole === 'PARADISE_ADMIN') {
        return true;
      }

      const branch = await prisma.branch.findUnique({
        where: { id: branchId },
        include: { hospital: true }
      });

      if (!branch) return false;

      const access = await prisma.userBranchAccess.findFirst({
        where: {
          userId,
          hospitalId: branch.hospitalId,
          OR: [
            { branchId: branchId },
            { branchId: null } // Hospital-wide access
          ]
        }
      });

      return !!access;
    } catch (error: any) {
      console.error('Error checking branch access:', error);
      return false;
    }
  }
}

