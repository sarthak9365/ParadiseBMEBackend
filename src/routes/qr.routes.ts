import { Router } from 'express';
import { QrController } from '../controllers/qr.controller';

const router = Router();

/**
 * @route   GET /api/qr/:qrCode
 * @desc    Public endpoint for QR code scanning (no auth required)
 * @access  Public
 */
router.get('/:qrCode', QrController.getByQrCode);

export default router;

