import prisma from '../config/database';

export class SubscriptionService {
  /**
   * Create or update subscription for asset
   */
  static async createOrUpdateSubscription(assetId: string, data: {
    status: string;
    version?: string;
    startDate?: Date;
    endDate?: Date;
    trialEndDate?: Date;
  }) {
    try {
      const asset = await prisma.asset.findUnique({ where: { id: assetId } });
      if (!asset) {
        throw new Error('Asset not found.');
      }

      // Calculate trial end date if starting trial
      if (data.status === 'TRIAL' && !data.trialEndDate) {
        const trialEnd = new Date();
        trialEnd.setDate(trialEnd.getDate() + 30); // 30-day trial
        data.trialEndDate = trialEnd;
      }

      const subscription = await prisma.subscription.upsert({
        where: { assetId },
        update: {
          status: data.status as any,
          version: data.version || '1.0',
          startDate: data.startDate || new Date(),
          endDate: data.endDate,
          trialEndDate: data.trialEndDate,
          isActive: data.status !== 'CANCELLED' && data.status !== 'EXPIRED'
        },
        create: {
          assetId,
          status: data.status as any,
          version: data.version || '1.0',
          startDate: data.startDate || new Date(),
          endDate: data.endDate,
          trialEndDate: data.trialEndDate,
          isActive: true
        }
      });

      // Update asset subscription status
      await prisma.asset.update({
        where: { id: assetId },
        data: {
          subscriptionStatus: data.status as any,
          subscriptionVersion: data.version || '1.0'
        }
      });

      return { success: true, data: subscription };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to create subscription.' };
    }
  }

  /**
   * Activate trial
   */
  static async activateTrial(assetId: string) {
    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + 30);

    return this.createOrUpdateSubscription(assetId, {
      status: 'TRIAL',
      version: '1.0',
      trialEndDate: trialEnd
    });
  }

  /**
   * Activate paid subscription
   */
  static async activateSubscription(assetId: string, data: {
    version: string;
    durationMonths: number;
  }) {
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + data.durationMonths);

    return this.createOrUpdateSubscription(assetId, {
      status: 'ACTIVE',
      version: data.version,
      endDate
    });
  }

  /**
   * Get expiring subscriptions
   */
  static async getExpiringSubscriptions(days: number = 30) {
    try {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + days);

      const subscriptions = await prisma.subscription.findMany({
        where: {
          status: 'ACTIVE',
          endDate: {
            lte: futureDate,
            gte: new Date()
          },
          isActive: true
        },
        include: {
          asset: {
            include: {
              branch: {
                include: {
                  hospital: {
                    select: {
                      id: true,
                      name: true
                    }
                  }
                }
              }
            }
          }
        },
        orderBy: {
          endDate: 'asc'
        }
      });

      return { success: true, data: subscriptions };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to fetch expiring subscriptions.' };
    }
  }

  /**
   * Get subscription by asset ID
   */
  static async getSubscriptionByAssetId(assetId: string) {
    try {
      const subscription = await prisma.subscription.findUnique({
        where: { assetId },
        include: {
          asset: {
            include: {
              branch: {
                include: {
                  hospital: {
                    select: {
                      id: true,
                      name: true
                    }
                  }
                }
              }
            }
          }
        }
      });

      if (!subscription) {
        return { success: false, message: 'Subscription not found.' };
      }

      return { success: true, data: subscription };
    } catch (error: any) {
      return { success: false, message: error.message || 'Failed to fetch subscription.' };
    }
  }
}

