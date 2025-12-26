import prisma from '../config/database';
import { v4 as uuidv4 } from 'uuid';

export class UserService {
  /**
   * Create user and send invitation
   */
  static async createUser(data: {
    email: string;
    firstName?: string;
    lastName?: string;
    role: string;
  }) {
    try {
      // Check if user already exists
      const existing = await prisma.user.findUnique({
        where: { email: data.email }
      });

      if (existing) {
        throw new Error('User with this email already exists.');
      }

      // Generate invitation token
      const invitationToken = uuidv4();
      const invitationTokenExpiry = new Date();
      invitationTokenExpiry.setDate(invitationTokenExpiry.getDate() + 7); // 7 days expiry

      const user = await prisma.user.create({
        data: {
          email: data.email,
          firstName: data.firstName,
          lastName: data.lastName,
          role: data.role as any,
          invitationToken,
          invitationTokenExpiry,
          isActive: true
        }
      });

      // TODO: Send invitation email with token

      return { success: true, data: user };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to create user.' };
    }
  }

  /**
   * Get all users with pagination and filters
   */
  static async getUsers(options: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    hospitalId?: string;
  }) {
    try {
      const page = options.page || 1;
      const limit = options.limit || 10;
      const skip = (page - 1) * limit;
      const search = options.search?.toLowerCase() || '';

      const where: any = {
        isActive: true,
        ...(options.role && { role: options.role }),
        ...(search && {
          OR: [
            { email: { contains: search, mode: 'insensitive' as const } },
            { firstName: { contains: search, mode: 'insensitive' as const } },
            { lastName: { contains: search, mode: 'insensitive' as const } }
          ]
        })
      };

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          skip,
          take: limit,
          include: {
            branchAccess: {
              include: {
                hospital: {
                  select: { id: true, name: true }
                },
                branch: {
                  select: { id: true, name: true }
                }
              }
            },
            _count: {
              select: { branchAccess: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        }),
        prisma.user.count({ where })
      ]);

      return {
        success: true,
        data: users,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to fetch users.' };
    }
  }

  /**
   * Get user by ID with access list
   */
  static async getUserById(id: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { id },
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

      return { success: true, data: user };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to fetch user.' };
    }
  }

  /**
   * Update user
   */
  static async updateUser(id: string, data: {
    firstName?: string;
    lastName?: string;
    role?: string;
    isActive?: boolean;
  }) {
    try {
      const user = await prisma.user.update({
        where: { id },
        data
      });

      return { success: true, data: user };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to update user.' };
    }
  }

  /**
   * Deactivate user
   */
  static async deactivateUser(id: string) {
    try {
      await prisma.user.update({
        where: { id },
        data: { isActive: false }
      });

      return { success: true, message: 'User deactivated successfully.' };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to deactivate user.' };
    }
  }

  /**
   * Resend invitation
   */
  static async resendInvitation(id: string) {
    try {
      const user = await prisma.user.findUnique({ where: { id } });
      if (!user) {
        throw new Error('User not found.');
      }

      // Generate new invitation token
      const invitationToken = uuidv4();
      const invitationTokenExpiry = new Date();
      invitationTokenExpiry.setDate(invitationTokenExpiry.getDate() + 7);

      await prisma.user.update({
        where: { id },
        data: {
          invitationToken,
          invitationTokenExpiry
        }
      });

      // TODO: Send invitation email

      return { success: true, message: 'Invitation sent successfully.' };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to resend invitation.' };
    }
  }
}

