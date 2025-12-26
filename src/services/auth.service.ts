import prisma from '../config/database';
import { OTPService } from './otp.service';
import { generateToken } from '../utils/jwt.util';
import { UserRole } from '@prisma/client';

type AccessItem = {
  hospitalId: string;
  hospitalName?: string;
  branchId: string | null;
  branchName?: string | null;
  role: UserRole;
  isHospitalWide: boolean;
};

export class AuthService {
  /**
   * Send OTP to email (Mock implementation)
   */
  static async sendOTP(email: string): Promise<{ success: boolean; message: string; otp?: string }> {
    try {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return { success: false, message: 'Invalid email format.' };
      }

      const result = await OTPService.sendOTP(email);

      return {
        success: true,
        message: result.message,
        otp: result.otp, // dev/testing only
      };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to send OTP.' };
    }
  }

  /**
   * Verify OTP and login
   */
  static async verifyOTP(
    email: string,
    otp: string
  ): Promise<{
    success: boolean;
    message: string;
    token?: string;
    user?: any;
  }> {
    try {
      // If verifyOTP is async in your OTPService, keep await. If not, this still works.
      const verification = await Promise.resolve(OTPService.verifyOTP(email, otp));

      if (!verification.valid) {
        return { success: false, message: verification.message };
      }

      let user: any;
      let accessList: AccessItem[] = [];

      try {
        user = await prisma.user.findUnique({
          where: { email },
          include: {
            branchAccess: {
              include: {
                hospital: { select: { id: true, name: true } },
                branch: { select: { id: true, name: true } },
              },
            },
          },
        });

        // Create user if not exists (dev default)
        if (!user) {
          user = await prisma.user.create({
            data: {
              email,
              role: UserRole.PARADISE_ADMIN, // ✅ enum, not string
              isActive: true,
            },
            include: {
              branchAccess: {
                include: {
                  hospital: { select: { id: true, name: true } },
                  branch: { select: { id: true, name: true } },
                },
              },
            },
          });
        }

        // Access list from DB
        if (user?.branchAccess?.length) {
          accessList = user.branchAccess.map((access: any) => ({
            hospitalId: access.hospitalId,
            hospitalName: access.hospital?.name,
            branchId: access.branchId ?? null,
            branchName: access.branch?.name ?? null,
            role: access.role as UserRole,
            isHospitalWide: !access.branchId,
          }));
        }

        // Paradise Admin => access to all hospitals + branches
        if (user?.role === UserRole.PARADISE_ADMIN) {
          const allHospitals = await prisma.hospital.findMany({
            where: { isActive: true },
            include: {
              branches: {
                where: { isActive: true },
                select: { id: true, name: true },
              },
            },
          });

          accessList = allHospitals.flatMap((hospital) => [
            {
              hospitalId: hospital.id,
              hospitalName: hospital.name,
              branchId: null,
              branchName: null,
              role: UserRole.PARADISE_ADMIN,
              isHospitalWide: true,
            },
            ...hospital.branches.map((branch) => ({
              hospitalId: hospital.id,
              hospitalName: hospital.name,
              branchId: branch.id,
              branchName: branch.name,
              role: UserRole.PARADISE_ADMIN,
              isHospitalWide: false,
            })),
          ]);
        }
      } catch (dbError: any) {
        // DB not available / schema mismatch => mock user
        console.warn('Database connection failed, using mock user:', dbError.message);
        user = {
          id: 'mock-user-id',
          email,
          role: UserRole.PARADISE_ADMIN, // ✅ enum
          isActive: true,
          firstName: null,
          lastName: null,
        };
        accessList = [];
      }

      if (!user.isActive) {
        return {
          success: false,
          message: 'Your account has been deactivated. Please contact administrator.',
        };
      }

      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: user.role as UserRole, // ✅ force enum typing
        accessList,
      });

      return {
        success: true,
        message: 'Login successful.',
        token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName ?? null,
          lastName: user.lastName ?? null,
          role: user.role,
          accessList,
        },
      };
    } catch (error: any) {
      console.error('Verify OTP error:', error);
      return { success: false, message: error.message || 'Failed to verify OTP.' };
    }
  }

  static async logout(): Promise<{ success: boolean; message: string }> {
    return { success: true, message: 'Logged out successfully.' };
  }
}
