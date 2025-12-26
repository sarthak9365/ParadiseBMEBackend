import { Router } from 'express';
import { body } from 'express-validator';
import { UserAccessController } from '../controllers/user-access.controller';
import { authMiddleware, requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

// All routes require authentication and admin role
router.use(authMiddleware);
router.use(requireAdmin);

// Validation middleware
const accessValidation = [
  body('hospitalId')
    .notEmpty()
    .withMessage('Hospital ID is required')
    .isUUID()
    .withMessage('Invalid hospital ID format'),
  body('branchId')
    .optional()
    .isUUID()
    .withMessage('Invalid branch ID format'),
  body('role')
    .notEmpty()
    .withMessage('Role is required')
    .isIn(['PARADISE_ADMIN', 'GENERAL_MANAGER', 'HOD', 'ASSISTANT_MANAGER', 'BIOMEDICAL_ENGINEER'])
    .withMessage('Invalid role')
];

/**
 * @route   POST /api/admin/users/:userId/access
 * @desc    Grant user access to hospital/branch
 * @access  Private (Admin only)
 */
router.post('/:userId/access', accessValidation, UserAccessController.grantAccess);

/**
 * @route   GET /api/admin/users/:userId/access
 * @desc    Get user's access list
 * @access  Private (Admin only)
 */
router.get('/:userId/access', UserAccessController.getUserAccess);

/**
 * @route   DELETE /api/admin/users/:userId/access/:accessId
 * @desc    Revoke user access
 * @access  Private (Admin only)
 */
router.delete('/:userId/access/:accessId', UserAccessController.revokeAccess);

export default router;

