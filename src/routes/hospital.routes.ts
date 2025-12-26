import { Router } from 'express';
import { body } from 'express-validator';
import { HospitalController } from '../controllers/hospital.controller';
import { BranchController } from '../controllers/branch.controller';
import { authMiddleware, requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

// All routes require authentication and admin role
router.use(authMiddleware);
router.use(requireAdmin);

// Validation middleware
const hospitalValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Hospital name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Hospital name must be between 2 and 100 characters'),
  body('address').optional().trim(),
  body('contactEmail').optional().isEmail().withMessage('Invalid email format'),
  body('contactPhone').optional().trim(),
];

/**
 * @route   POST /api/admin/hospitals
 * @desc    Create a new hospital
 * @access  Private (Admin only)
 */
router.post('/', hospitalValidation, HospitalController.create);

/**
 * @route   GET /api/admin/hospitals
 * @desc    Get all hospitals with pagination and search
 * @access  Private (Admin only)
 */
router.get('/', HospitalController.getAll);

/**
 * ✅ NEW (moved from server.ts)
 * @route   GET /api/admin/hospitals/:hospitalId/branches
 * @desc    Get branches by hospital
 * @access  Private (Admin only)
 */
router.get('/:hospitalId/branches', BranchController.getByHospital);

/**
 * @route   GET /api/admin/hospitals/:id
 * @desc    Get hospital by ID
 * @access  Private (Admin only)
 */
router.get('/:id', HospitalController.getById);

/**
 * @route   PUT /api/admin/hospitals/:id
 * @desc    Update hospital
 * @access  Private (Admin only)
 */
router.put('/:id', hospitalValidation, HospitalController.update);

/**
 * @route   DELETE /api/admin/hospitals/:id
 * @desc    Soft delete hospital
 * @access  Private (Admin only)
 */
router.delete('/:id', HospitalController.delete);

export default router;
