import { Router } from 'express';
import { body } from 'express-validator';
import { BranchController } from '../controllers/branch.controller';
import { authMiddleware, requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

// All routes require authentication and admin role
router.use(authMiddleware);
router.use(requireAdmin);

// Validation middleware
const branchValidation = [
  body('hospitalId')
    .notEmpty()
    .withMessage('Hospital ID is required')
    .isUUID()
    .withMessage('Invalid hospital ID format'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Branch name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Branch name must be between 2 and 100 characters'),
  body('address').optional().trim(),
  body('contactEmail').optional().isEmail().withMessage('Invalid email format'),
  body('contactPhone').optional().trim()
];

/**
 * @route   POST /api/admin/branches
 * @desc    Create a new branch
 * @access  Private (Admin only)
 */
router.post('/', branchValidation, BranchController.create);

/**
 * @route   GET /api/admin/branches/:id
 * @desc    Get branch by ID
 * @access  Private (Admin only)
 */
router.get('/:id', BranchController.getById);

/**
 * @route   PUT /api/admin/branches/:id
 * @desc    Update branch
 * @access  Private (Admin only)
 */
router.put('/:id', branchValidation.slice(1), BranchController.update); // Skip hospitalId validation for update

/**
 * @route   DELETE /api/admin/branches/:id
 * @desc    Soft delete branch
 * @access  Private (Admin only)
 */
router.delete('/:id', BranchController.delete);

/**
 * @route   POST /api/admin/branches/by-ids
 * @desc    Get branches by IDs (for filtering)
 * @access  Private (Admin only)
 */
router.post('/by-ids', BranchController.getByIds);

export default router;

