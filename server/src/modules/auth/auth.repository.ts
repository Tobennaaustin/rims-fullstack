import { Types } from 'mongoose';
import { User, IUser } from '@/models';

/**
 * Data-access for authentication. The repository is the only layer that
 * touches the User model for auth concerns, keeping the service persistence-agnostic.
 */
export const authRepository = {
  findByUsernameWithSecret(username: string) {
    return User.findOne({ username }).select('+passwordHash +refreshTokenHash');
  },

  findByIdWithSecret(id: string) {
    return User.findById(id).select('+passwordHash +refreshTokenHash');
  },

  findById(id: string) {
    return User.findById(id);
  },

  findByResetToken(token: string) {
    return User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetToken +passwordResetExpires');
  },

  async save(user: IUser): Promise<IUser> {
    return user.save();
  },

  updateById(id: string | Types.ObjectId, update: Partial<IUser>) {
    return User.findByIdAndUpdate(id, update, { new: true });
  },
};
