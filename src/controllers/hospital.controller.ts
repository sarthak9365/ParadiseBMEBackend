import { Request, Response } from 'express';
import { HospitalService } from '../services/hospital.service';
import { body, validationResult } from 'express-validator';

export class HospitalController {
  /**
   * Create hospital
   * POST /api/admin/hospitals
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

      const result = await HospitalService.createHospital(req.body);
      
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
   * Get all hospitals
   * GET /api/admin/hospitals
   */
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string;
      const includeBranches = req.query.includeBranches === 'true';

      const result = await HospitalService.getHospitals({
        page,
        limit,
        search,
        includeBranches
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
   * Get hospital by ID
   * GET /api/admin/hospitals/:id
   */
  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const includeBranches = req.query.includeBranches !== 'false';
      const result = await HospitalService.getHospitalById(req.params.id, includeBranches);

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
   * Update hospital
   * PUT /api/admin/hospitals/:id
   */
  static async update(req: Request, res: Response): Promise<void> {
    try {
      const result = await HospitalService.updateHospital(req.params.id, req.body);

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
   * Delete hospital
   * DELETE /api/admin/hospitals/:id
   */
  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const result = await HospitalService.deleteHospital(req.params.id);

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

