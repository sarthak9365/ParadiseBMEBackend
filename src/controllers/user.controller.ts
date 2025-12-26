import { Request, Response } from 'express';
import { UserService } from '../services/user.service';
import { body, validationResult } from 'express-validator';

export class UserController {
  /**
   * Create user
   * POST /api/admin/users
   */
  static async create(req: Request, res: Response): Promise<void> {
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

      const result = await UserService.createUser(req.body);
      
      if (result.success) {
        res.status(201).json(result);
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
   * Get all users
   * GET /api/admin/users
   */
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string;
      const role = req.query.role as string;
      const hospitalId = req.query.hospitalId as string;

      const result = await UserService.getUsers({
        page,
        limit,
        search,
        role,
        hospitalId
      });

      res.status(200).json(result);
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  /**
   * Get user by ID
   * GET /api/admin/users/:id
   */
  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const result = await UserService.getUserById(req.params.id);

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

  /**
   * Update user
   * PUT /api/admin/users/:id
   */
  static async update(req: Request, res: Response): Promise<void> {
    try {
      const result = await UserService.updateUser(req.params.id, req.body);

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
   * Deactivate user
   * DELETE /api/admin/users/:id
   */
  static async deactivate(req: Request, res: Response): Promise<void> {
    try {
      const result = await UserService.deactivateUser(req.params.id);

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
   * Resend invitation
   * POST /api/admin/users/:id/resend-invitation
   */
  static async resendInvitation(req: Request, res: Response): Promise<void> {
    try {
      const result = await UserService.resendInvitation(req.params.id);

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
}

