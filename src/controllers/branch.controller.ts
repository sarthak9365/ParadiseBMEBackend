import { Request, Response } from 'express';
import { BranchService } from '../services/branch.service';
import { body, validationResult } from 'express-validator';

export class BranchController {
  /**
   * Create branch
   * POST /api/admin/branches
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

      const result = await BranchService.createBranch(req.body);
      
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
   * Get branches by hospital
   * GET /api/admin/hospitals/:hospitalId/branches
   */
  static async getByHospital(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string;

      const result = await BranchService.getBranchesByHospital(req.params.hospitalId, {
        page,
        limit,
        search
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
   * Get branch by ID
   * GET /api/admin/branches/:id
   */
  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const result = await BranchService.getBranchById(req.params.id);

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
   * Update branch
   * PUT /api/admin/branches/:id
   */
  static async update(req: Request, res: Response): Promise<void> {
    try {
      const result = await BranchService.updateBranch(req.params.id, req.body);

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
   * Delete branch
   * DELETE /api/admin/branches/:id
   */
  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const result = await BranchService.deleteBranch(req.params.id);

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
   * Get branches by IDs (for filtering)
   * POST /api/admin/branches/by-ids
   */
  static async getByIds(req: Request, res: Response): Promise<void> {
    try {
      const { branchIds } = req.body;
      
      if (!Array.isArray(branchIds)) {
        res.status(400).json({
          success: false,
          message: 'branchIds must be an array'
        });
        return;
      }

      const result = await BranchService.getBranchesByIds(branchIds);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
}

