import { Router } from 'express';
import { body } from 'express-validator';
import { AuthController } from '../controllers/auth.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

// Validation middleware
const emailValidation = body('email')
  .isEmail()
  .withMessage('Please provide a valid email address')
  .normalizeEmail();

const otpValidation = body('otp')
  .isLength({ min: 6, max: 6 })
  .withMessage('OTP must be 6 digits')
  .isNumeric()
  .withMessage('OTP must contain only numbers');

/**
 * @route   POST /api/auth/send-otp
 * @desc    Send OTP to email (Mock - returns OTP for testing)
 * @access  Public
 */
router.post(
  '/send-otp',
  [emailValidation],
  AuthController.sendOTP
);

/**
 * @route   POST /api/auth/verify-otp
 * @desc    Verify OTP and login
 * @access  Public
 */
router.post(
  '/verify-otp',
  [emailValidation, otpValidation],
  AuthController.verifyOtp
);

/**
 * @route   GET /api/auth/me
 * @desc    Get current user with access list
 * @access  Private
 */
router.get('/me', authMiddleware, AuthController.getMe);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user
 * @access  Public
 */
router.post('/logout', AuthController.logout);

export default router;

