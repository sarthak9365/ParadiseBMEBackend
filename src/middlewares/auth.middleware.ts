import { Request, Response, NextFunction } from 'express';
import { verifyToken, TokenPayload } from '../utils/jwt.util';
import prisma from '../config/database';

// ✅ One shared type for access list everywhere
export type AccessItem = {
  hospitalId: string;
  hospitalName?: string;
  branchId: string | null;     // ✅ always present, nullable
  branchName?: string | null;
  role: string;
  isHospitalWide: boolean;
};

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        email: string;
        role: string;
        accessList: AccessItem[]; // ✅ always array (even empty)
      };
    }
  }
}

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ success: false, message: 'No token provided. Please login.' });
      return;
    }

    const token = authHeader.substring(7);
    const decoded: TokenPayload | null = verifyToken(token);

    if (!decoded) {
      res.status(401).json({ success: false, message: 'Invalid or expired token. Please login again.' });
      return;
    }

    try {
      // Verify user still exists and is active
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, email: true, role: true, isActive: true },
      });

      if (!user || !user.isActive) {
        res.status(401).json({ success: false, message: 'User account is inactive or deleted.' });
        return;
      }

      let accessList: AccessItem[] = [];

      if (user.role === 'PARADISE_ADMIN') {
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
            role: 'PARADISE_ADMIN',
            isHospitalWide: true,
          },
          ...hospital.branches.map((branch) => ({
            hospitalId: hospital.id,
            hospitalName: hospital.name,
            branchId: branch.id,
            branchName: branch.name,
            role: 'PARADISE_ADMIN',
            isHospitalWide: false,
          })),
        ]);
      } else {
        const accessRecords = await prisma.userBranchAccess.findMany({
          where: { userId: user.id },
          include: {
            hospital: { select: { id: true, name: true } },
            branch: { select: { id: true, name: true } },
          },
        });

        accessList = accessRecords.map((access) => ({
          hospitalId: access.hospitalId,
          hospitalName: access.hospital?.name,
          branchId: access.branchId ?? null, // ✅ normalize undefined -> null
          branchName: access.branch?.name ?? null,
          role: access.role,
          isHospitalWide: !access.branchId,
        }));
      }

      req.user = {
        userId: user.id,
        email: user.email,
        role: user.role,
        accessList,
      };

      next();
    } catch (dbError) {
      // DB down / mismatch -> fallback to token payload
      console.warn('Database check failed, using token data:', dbError);

      req.user = {
        userId: decoded.userId,
        email: decoded.email,
        role: decoded.role,
        accessList: decoded.accessList
          ? decoded.accessList.map((a) => ({
              hospitalId: a.hospitalId,
              hospitalName: a.hospitalName,
              branchId: a.branchId ?? null,
              branchName: a.branchName ?? null,
              role: a.role,
              isHospitalWide: a.isHospitalWide,
            }))
          : [],
      };

      next();
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ success: false, message: 'Authentication failed.' });
  }
};

// Role-based middleware factory
export const requireRole = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: 'Insufficient permissions. Required role: ' + allowedRoles.join(' or '),
      });
      return;
    }

    next();
  };
};

export const requireAdmin = requireRole('PARADISE_ADMIN');
