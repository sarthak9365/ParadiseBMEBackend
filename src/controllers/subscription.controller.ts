import { Request, Response } from 'express';
import { SubscriptionService } from '../services/subscription.service';
import { body, validationResult } from 'express-validator';

export class SubscriptionController {
  /**
   * Create or update subscription
   * POST /api/admin/subscriptions
   */
  static async createOrUpdate(req: Request, res: Response): Promise<void> {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
        return;
      }

      const { assetId, ...data } = req.body;
      const result = await SubscriptionService.createOrUpdateSubscription(assetId, data);

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  /**
   * Activate trial
   * POST /api/admin/subscriptions/:assetId/activate-trial
   */
  static async activateTrial(req: Request, res: Response): Promise<void> {
    try {
      const result = await SubscriptionService.activateTrial(req.params.assetId);

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  /**
   * Activate paid subscription
   * POST /api/admin/subscriptions/:assetId/activate
   */
  static async activate(req: Request, res: Response): Promise<void> {
    try {
      const { version, durationMonths } = req.body;
      const result = await SubscriptionService.activateSubscription(req.params.assetId, {
        version,
        durationMonths
      });

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  /**
   * Get expiring subscriptions
   * GET /api/admin/subscriptions/expiring
   */
  static async getExpiring(req: Request, res: Response): Promise<void> {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const result = await SubscriptionService.getExpiringSubscriptions(days);

      res.status(200).json(result);
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  /**
   * Get subscription by asset ID
   * GET /api/admin/subscriptions/asset/:assetId
   */
  static async getByAssetId(req: Request, res: Response): Promise<void> {
    try {
      const result = await SubscriptionService.getSubscriptionByAssetId(req.params.assetId);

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

