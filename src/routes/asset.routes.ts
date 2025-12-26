import { Router } from 'express';
import { body } from 'express-validator';
import { AssetController } from '../controllers/asset.controller';
import { authMiddleware, requireRole, requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// Validation middleware
const assetValidation = [
  body('branchId')
    .notEmpty()
    .withMessage('Branch ID is required')
    .isUUID()
    .withMessage('Invalid branch ID format'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('machineName')
    .trim()
    .notEmpty()
    .withMessage('Machine name is required')
    .isLength({ min: 2, max: 200 })
    .withMessage('Machine name must be between 2 and 200 characters'),
  body('model').trim().notEmpty().withMessage('Model is required'),
  body('serialNumber').trim().notEmpty().withMessage('Serial number is required'),
];

/**
 * ✅ Who can create assets?
 * - Admin, GM, HOD, Assistant Manager
 * - (Not BME)
 */
router.post(
  '/',
  requireRole('PARADISE_ADMIN', 'GENERAL_MANAGER', 'HOD', 'ASSISTANT_MANAGER'),
  assetValidation,
  AssetController.create
);

/**
 * Get all assets (respects access)
 */
router.get('/', AssetController.getAll);

/**
 * Get assets by branch IDs
 */
router.post('/by-branches', AssetController.getByBranches);

/**
 * Get asset by ID
 */
router.get('/:id', AssetController.getById);

/**
 * Update asset (role logic is enforced in service)
 * - BME can update only PMS/Calibration dates
 */
router.put('/:id', AssetController.update);

/**
 * Delete asset (Admin only)
 */
router.delete('/:id', requireAdmin, AssetController.delete);

export default router;
