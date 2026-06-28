import { userRepository, UserListFilter } from './user.repository';
import { hashPassword } from '@/utils/password';
import { ConflictError, NotFoundError, BadRequestError } from '@/shared/errors';
import { activityLogService } from '@/services/activityLog.service';
import { AuditAction } from '@/constants';
import { IUser } from '@/models';
import { CreateUserDto, UpdateUserDto } from './user.validation';
import { getPagination, buildMeta } from '@/shared/utils/pagination';

function sanitize(user: IUser) {
  return user.toJSON();
}

export const userService = {
  async create(dto: CreateUserDto, actorId: string) {
    const existing = await userRepository.findByUsername(dto.username);
    if (existing) throw new ConflictError('Username is already taken');

    const passwordHash = await hashPassword(dto.password);
    const user = await userRepository.create({
      username: dto.username,
      fullName: dto.fullName,
      ...(dto.email ? { email: dto.email } : {}),
      passwordHash,
      role: dto.role,
    });

    await activityLogService.record({
      userId: actorId,
      action: AuditAction.USER_CREATED,
      description: `Created user ${user.username} (${user.role})`,
      entityType: 'User',
      entityId: user._id,
    });

    return sanitize(user);
  },

  async list(query: { page?: unknown; limit?: unknown } & UserListFilter) {
    const { page, limit, skip } = getPagination(query);
    const { items, total } = await userRepository.paginate(
      { search: query.search, role: query.role, isActive: query.isActive },
      skip,
      limit,
    );
    return { items: items.map((u) => u.toJSON()), meta: buildMeta(page, limit, total) };
  },

  async getById(id: string) {
    const user = await userRepository.findById(id);
    if (!user) throw new NotFoundError('User');
    return sanitize(user);
  },

  async update(id: string, dto: UpdateUserDto, actorId: string) {
    const user = await userRepository.updateById(id, dto);
    if (!user) throw new NotFoundError('User');
    await activityLogService.record({
      userId: actorId,
      action: AuditAction.USER_UPDATED,
      description: `Updated user ${user.username}`,
      entityType: 'User',
      entityId: user._id,
    });
    return sanitize(user);
  },

  /** Soft delete (BR-9): deactivate to preserve audit/sales references. */
  async deactivate(id: string, actorId: string) {
    if (id === actorId) throw new BadRequestError('You cannot deactivate your own account');
    const user = await userRepository.updateById(id, { isActive: false, refreshTokenHash: null });
    if (!user) throw new NotFoundError('User');
    await activityLogService.record({
      userId: actorId,
      action: AuditAction.USER_DELETED,
      description: `Deactivated user ${user.username}`,
      entityType: 'User',
      entityId: user._id,
    });
    return sanitize(user);
  },
};
