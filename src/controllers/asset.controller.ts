import { Request, Response } from 'express';
import { AssetService } from '../services/asset.service';
import { validationResult } from 'express-validator';
import { UserAccessService } from '../services/user-access.service';

export class AssetController {
  /**
   * Create asset
   * POST /api/admin/assets
   */
  static async create(req: Request, res: Response): Promise<void> {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
        return;
      }

      const result = await AssetService.createAsset(req.body);

      if (result.success) res.status(201).json(result);
      else res.status(400).json(result);
    } catch {
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  /**
   * Get all assets with filters
   * GET /api/admin/assets
   */
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = (req.query.search as string) || undefined;

      const hospitalIds = req.query.hospitalIds
        ? (req.query.hospitalIds as string).split(',').filter(Boolean)
        : undefined;

      const branchIds = req.query.branchIds
        ? (req.query.branchIds as string).split(',').filter(Boolean)
        : undefined;

      const category = (req.query.category as string) || undefined;
      const subscriptionStatus = (req.query.subscriptionStatus as string) || undefined;

      const user = (req as any).user;
      if (!user?.userId || !user?.role) {
        res.status(401).json({ success: false, message: 'Authentication required.' });
        return;
      }

      const result = await AssetService.getAssets({
        page,
        limit,
        search,
        hospitalIds,
        branchIds,
        category,
        subscriptionStatus,

        // ✅ pass access context
        userId: user.userId,
        userRole: user.role,
        accessList: user.accessList || [],
      });

      res.status(200).json(result);
    } catch {
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  /**
   * Get assets by branch IDs
   * POST /api/admin/assets/by-branches
   */
  static async getByBranches(req: Request, res: Response): Promise<void> {
    try {
      const { branchIds } = req.body;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = (req.query.search as string) || undefined;

      if (!Array.isArray(branchIds)) {
        res.status(400).json({ success: false, message: 'branchIds must be an array' });
        return;
      }

      const result = await AssetService.getAssetsByBranchIds(branchIds, { page, limit, search });
      res.status(200).json(result);
    } catch {
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  /**
   * Get asset by ID
   * GET /api/admin/assets/:id
   */
  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const result = await AssetService.getAssetById(req.params.id);

      if (result.success) res.status(200).json(result);
      else res.status(404).json(result);
    } catch {
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  /**
   * Update asset
   * PUT /api/admin/assets/:id
   */
  static async update(req: Request, res: Response): Promise<void> {
    try {
      const user = (req as any).user;
      if (!user?.userId || !user?.role) {
        res.status(401).json({ success: false, message: 'Authentication required.' });
        return;
      }

      const userId = user.userId;
      const userRole = user.role;

      // 1) Load asset
      const assetResp = await AssetService.getAssetById(req.params.id);
      if (!assetResp.success || !assetResp.data) {
        res.status(404).json({ success: false, message: 'Asset not found.' });
        return;
      }

      // 2) Check branch access (non-admin)
      const branchId = assetResp.data.branchId;
      const hasAccess = await UserAccessService.hasBranchAccess(userId, userRole, branchId);

      if (!hasAccess && userRole !== 'PARADISE_ADMIN') {
        res.status(403).json({ success: false, message: 'You do not have access to this asset.' });
        return;
      }

      // 3) Update (service enforces role restrictions + subscription gating + BME locks)
      const result = await AssetService.updateAsset(req.params.id, req.body, userId, userRole);

      if (result.success) res.status(200).json(result);
      else res.status(400).json(result);
    } catch {
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  /**
   * Delete asset
   * DELETE /api/admin/assets/:id
   */
  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const result = await AssetService.deleteAsset(req.params.id);

      if (result.success) res.status(200).json(result);
      else res.status(400).json(result);
    } catch {
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }
}
