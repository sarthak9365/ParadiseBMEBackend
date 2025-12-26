import { Router } from 'express';
import { SubscriptionController } from '../controllers/subscription.controller';
import { authMiddleware, requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

// All routes require authentication and admin role
router.use(authMiddleware);
router.use(requireAdmin);

/**
 * @route   POST /api/admin/subscriptions
 * @desc    Create or update subscription
 * @access  Private (Admin only)
 */
router.post('/', SubscriptionController.createOrUpdate);

/**
 * @route   POST /api/admin/subscriptions/:assetId/activate-trial
 * @desc    Activate trial subscription
 * @access  Private (Admin only)
 */
router.post('/:assetId/activate-trial', SubscriptionController.activateTrial);

/**
 * @route   POST /api/admin/subscriptions/:assetId/activate
 * @desc    Activate paid subscription
 * @access  Private (Admin only)
 */
router.post('/:assetId/activate', SubscriptionController.activate);

/**
 * @route   GET /api/admin/subscriptions/expiring
 * @desc    Get expiring subscriptions
 * @access  Private (Admin only)
 */
router.get('/expiring', SubscriptionController.getExpiring);

/**
 * @route   GET /api/admin/subscriptions/asset/:assetId
 * @desc    Get subscription by asset ID
 * @access  Private (Admin only)
 */
router.get('/asset/:assetId', SubscriptionController.getByAssetId);

export default router;

