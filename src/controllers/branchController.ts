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
  body('contactPhone').optional().trim()
];

/**
 * @route   POST /api/admin/hospitals
 */
router.post('/', hospitalValidation, HospitalController.create);

/**
 * @route   GET /api/admin/hospitals
 */
router.get('/', HospitalController.getAll);

/**
 * @route   GET /api/admin/hospitals/:id
 */
router.get('/:id', HospitalController.getById);

/**
 * ✅ NEW
 * @route   GET /api/admin/hospitals/:hospitalId/branches
 * @desc    List branches for a hospital (pagination + search)
 */
router.get('/:hospitalId/branches', BranchController.getByHospital);

/**
 * @route   PUT /api/admin/hospitals/:id
 */
router.put('/:id', hospitalValidation, HospitalController.update);

/**
 * @route   DELETE /api/admin/hospitals/:id
 */
router.delete('/:id', HospitalController.delete);

export default router;
