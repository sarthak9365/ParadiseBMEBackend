import { Request, Response, NextFunction } from 'express';

type AccessCheckMode = 'HOSPITAL' | 'BRANCH' | 'ASSET_BRANCH';

/**
 * Ensure authenticated user has access to hospital/branch.
 * - HOSPITAL: requires req.params.hospitalId OR req.body.hospitalId
 * - BRANCH: requires req.params.branchId OR req.body.branchId
 * - ASSET_BRANCH: requires req.assetBranchId to be set earlier (from DB lookup)
 */
export const requireAccess = (mode: AccessCheckMode) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = req.user;

    if (!user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    // Paradise Admin can access everything
    if (user.role === 'PARADISE_ADMIN') {
      next();
      return;
    }

    const accessList = user.accessList || [];

    // Determine target IDs based on mode
    const hospitalId =
      (req.params as any).hospitalId ||
      (req.body as any).hospitalId ||
      (req.query as any).hospitalId ||
      null;

    const branchId =
      (req.params as any).branchId ||
      (req.body as any).branchId ||
      (req.query as any).branchId ||
      null;

    if (mode === 'HOSPITAL') {
      if (!hospitalId) {
        res.status(400).json({ success: false, message: 'hospitalId is required.' });
        return;
      }

      const hasHospitalAccess = accessList.some(a => a.hospitalId === hospitalId);
      if (!hasHospitalAccess) {
        res.status(403).json({ success: false, message: 'No access to this hospital.' });
        return;
      }

      next();
      return;
    }

    if (mode === 'BRANCH') {
      if (!branchId) {
        res.status(400).json({ success: false, message: 'branchId is required.' });
        return;
      }

      const hasBranchAccess = accessList.some(a =>
        a.branchId === branchId || (a.isHospitalWide && a.branchId === null)
      );

      if (!hasBranchAccess) {
        res.status(403).json({ success: false, message: 'No access to this branch.' });
        return;
      }

      next();
      return;
    }

    // ASSET_BRANCH mode: controller should attach (req as any).assetBranchId
    const assetBranchId = (req as any).assetBranchId as string | undefined;

    if (!assetBranchId) {
      res.status(500).json({ success: false, message: 'Internal access check failed (assetBranchId missing).' });
      return;
    }

    const hasAssetBranchAccess = accessList.some(a =>
      a.branchId === assetBranchId || (a.isHospitalWide && a.branchId === null)
    );

    if (!hasAssetBranchAccess) {
      res.status(403).json({ success: false, message: 'No access to this asset.' });
      return;
    }

    next();
  };
};
