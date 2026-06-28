import { Schema, model, Document, Types } from 'mongoose';
import { Role, ROLES } from '@/constants/roles';

export interface IUser extends Document {
  _id: Types.ObjectId;
  username: string;
  email?: string;
  passwordHash: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  failedLoginAttempts: number;
  lockUntil?: Date | null;
  refreshTokenHash?: string | null;
  passwordResetToken?: string | null;
  passwordResetExpires?: Date | null;
  lastLoginAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  /** Virtual: true while the account is within an active lock window. */
  readonly isLocked: boolean;
}

const userSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username must be at most 30 characters'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address'],
    },
    passwordHash: { type: String, required: true, select: false },
    fullName: { type: String, required: [true, 'Full name is required'], trim: true, maxlength: 100 },
    role: { type: String, enum: { values: ROLES, message: 'Invalid role' }, required: true },
    isActive: { type: Boolean, default: true },
    failedLoginAttempts: { type: Number, default: 0, min: 0 },
    lockUntil: { type: Date, default: null },
    refreshTokenHash: { type: String, default: null, select: false },
    passwordResetToken: { type: String, default: null, select: false },
    passwordResetExpires: { type: Date, default: null, select: false },
    lastLoginAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        Reflect.deleteProperty(ret, 'passwordHash');
        Reflect.deleteProperty(ret, 'refreshTokenHash');
        Reflect.deleteProperty(ret, 'passwordResetToken');
        Reflect.deleteProperty(ret, 'passwordResetExpires');
        Reflect.deleteProperty(ret, '__v');
        return ret;
      },
    },
  },
);

userSchema.virtual('isLocked').get(function (this: IUser): boolean {
  return Boolean(this.lockUntil && this.lockUntil.getTime() > Date.now());
});

userSchema.index({ role: 1 });
userSchema.index({ isActive: 1 });

export const User = model<IUser>('User', userSchema);
