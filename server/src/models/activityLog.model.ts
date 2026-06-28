import { Schema, model, Document, Types } from 'mongoose';
import { AuditAction } from '@/constants';

/** Audit trail (PDR §10). */
export interface IActivityLog extends Document {
  _id: Types.ObjectId;
  user?: Types.ObjectId | null;
  action: AuditAction;
  description: string;
  entityType?: string;
  entityId?: Types.ObjectId | null;
  ipAddress?: string;
  createdAt: Date;
  updatedAt: Date;
}

const activityLogSchema = new Schema<IActivityLog>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    action: { type: String, enum: Object.values(AuditAction), required: true },
    description: { type: String, required: true, maxlength: 300 },
    entityType: { type: String, trim: true },
    entityId: { type: Schema.Types.ObjectId, default: null },
    ipAddress: { type: String, trim: true },
  },
  { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = String(ret._id); Reflect.deleteProperty(ret, '__v'); return ret; } } },
);

activityLogSchema.index({ user: 1, createdAt: -1 });
activityLogSchema.index({ action: 1, createdAt: -1 });

export const ActivityLog = model<IActivityLog>('ActivityLog', activityLogSchema);
