import { Types, ClientSession } from 'mongoose';
import { ActivityLog } from '@/models';
import { AuditAction } from '@/constants';
import { logger } from '@/shared/utils/logger';

export interface LogInput {
  userId?: string | Types.ObjectId | null;
  action: AuditAction;
  description: string;
  entityType?: string;
  entityId?: string | Types.ObjectId | null;
  ipAddress?: string;
  session?: ClientSession;
}

/**
 * Centralised audit logging (PDR §10). Logging failures must never break the
 * primary operation, so errors are swallowed and reported, except when a
 * session is supplied (then it participates in the caller's transaction).
 */
export const activityLogService = {
  async record(input: LogInput): Promise<void> {
    const doc = {
      user: input.userId ?? null,
      action: input.action,
      description: input.description,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      ipAddress: input.ipAddress,
    };

    try {
      if (input.session) {
        await ActivityLog.create([doc], { session: input.session });
      } else {
        await ActivityLog.create(doc);
      }
    } catch (err) {
      logger.error('Failed to write activity log', { action: input.action, err: (err as Error).message });
    }
  },
};
