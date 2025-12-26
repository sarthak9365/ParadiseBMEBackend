import { Request, Response } from 'express';
import { QrService } from '../services/qr.service';

export class QrController {
  /**
   * Get asset by QR code (public endpoint)
   * GET /api/qr/:qrCode
   */
  static async getByQrCode(req: Request, res: Response): Promise<void> {
    try {
      const result = await QrService.getAssetByQrCode(req.params.qrCode);

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(404).json(result);
      }
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
}

