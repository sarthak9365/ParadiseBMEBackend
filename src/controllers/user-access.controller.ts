import { Request, Response } from 'express';
import { UserAccessService } from '../services/user-access.service';
import { body, validationResult } from 'express-validator';

export class UserAccessController {
  /**
   * Grant access to user
   * POST /api/admin/users/:userId/access
   */
  static async grantAccess(req: Request, res: Response): Promise<void> {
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

      const result = await UserAccessService.grantAccess({
        userId: req.params.userId,
        ...req.body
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
   * Revoke access
   * DELETE /api/admin/users/:userId/access/:accessId
   */
  static async revokeAccess(req: Request, res: Response): Promise<void> {
    try {
      const result = await UserAccessService.revokeAccess(req.params.accessId);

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
   * Get user access list
   * GET /api/admin/users/:userId/access
   */
  static async getUserAccess(req: Request, res: Response): Promise<void> {
    try {
      const result = await UserAccessService.getUserAccess(req.params.userId);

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

