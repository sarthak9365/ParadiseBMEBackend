import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';

export interface TokenPayload {
  userId: string;
  email: string;
  role: UserRole; // ✅
  accessList?: Array<{
    hospitalId: string;
    hospitalName?: string;
    branchId: string | null;
    branchName?: string | null;
    role: UserRole;
    isHospitalWide: boolean;
  }>;
}

export const generateToken = (payload: TokenPayload): string => {
  const secret = process.env.JWT_SECRET || 'default-secret';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  
  return jwt.sign(payload, secret, { expiresIn });
};

export const verifyToken = (token: string): TokenPayload | null => {
  try {
    const secret = process.env.JWT_SECRET || 'default-secret';
    const decoded = jwt.verify(token, secret);

    if (!decoded || typeof decoded !== 'object') return null;

    const d = decoded as any;

    if (typeof d.userId !== 'string' || typeof d.email !== 'string' || typeof d.role !== 'string') {
      return null;
    }

    return d as TokenPayload;
  } catch {
    return null;
  }
};


