import { Router } from 'express';
import { body } from 'express-validator';
import { UserController } from '../controllers/user.controller';
import { authMiddleware, requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

// All routes require authentication and admin role
router.use(authMiddleware);
router.use(requireAdmin);

// Validation middleware
const userValidation = [
  body('email')
    .isEmail()
    .withMessage('Valid email is required')
    .normalizeEmail(),
  body('firstName').optional().trim(),
  body('lastName').optional().trim(),
  body('role')
    .notEmpty()
    .withMessage('Role is required')
    .isIn(['PARADISE_ADMIN', 'GENERAL_MANAGER', 'HOD', 'ASSISTANT_MANAGER', 'BIOMEDICAL_ENGINEER'])
    .withMessage('Invalid role')
];

/**
 * @route   POST /api/admin/users
 * @desc    Create user and send invitation
 * @access  Private (Admin only)
 */
router.post('/', userValidation, UserController.create);

/**
 * @route   GET /api/admin/users
 * @desc    Get all users with filters
 * @access  Private (Admin only)
 */
router.get('/', UserController.getAll);

/**
 * @route   GET /api/admin/users/:id
 * @desc    Get user by ID with access list
 * @access  Private (Admin only)
 */
router.get('/:id', UserController.getById);

/**
 * @route   PUT /api/admin/users/:id
 * @desc    Update user
 * @access  Private (Admin only)
 */
router.put('/:id', UserController.update);

/**
 * @route   DELETE /api/admin/users/:id
 * @desc    Deactivate user
 * @access  Private (Admin only)
 */
router.delete('/:id', UserController.deactivate);

/**
 * @route   POST /api/admin/users/:id/resend-invitation
 * @desc    Resend invitation email
 * @access  Private (Admin only)
 */
router.post('/:id/resend-invitation', UserController.resendInvitation);

export default router;

