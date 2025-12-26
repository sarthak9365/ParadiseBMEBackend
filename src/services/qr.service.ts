import prisma from '../config/database';
import { v4 as uuidv4 } from 'uuid';

export class QrService {
  /**
   * Get asset by QR code (public - no auth required)
   */
  static async getAssetByQrCode(qrCode: string) {
    try {
      const asset = await prisma.asset.findUnique({
        where: { qrCode },
        include: {
          branch: {
            include: {
              hospital: {
                select: {
                  id: true,
                  name: true
                }
              }
            }
          },
          subscription: true
        }
      });

      if (!asset) {
        return { success: false, message: 'Asset not found for this QR code.' };
      }

      // Check if subscription is active
      const isSubscriptionActive = asset.subscriptionStatus === 'ACTIVE' || asset.subscriptionStatus === 'TRIAL';

      return {
        success: true,
        data: {
          ...asset,
          isSubscriptionActive
        }
      };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to fetch asset.' };
    }
  }

  /**
   * Generate QR code for asset
   */
  static async generateQrCode(assetId: string) {
    try {
      const asset = await prisma.asset.findUnique({ where: { id: assetId } });
      
      if (!asset) {
        throw new Error('Asset not found.');
      }

      // If QR code already exists, return it
      if (asset.qrCode) {
        return { success: true, data: { qrCode: asset.qrCode } };
      }

      // Generate new QR code
      const qrCode = uuidv4().substring(0, 8).toUpperCase();

      await prisma.asset.update({
        where: { id: assetId },
        data: { qrCode }
      });

      return { success: true, data: { qrCode } };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to generate QR code.' };
    }
  }
}

