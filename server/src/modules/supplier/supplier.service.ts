import { supplierRepository, SupplierListFilter } from './supplier.repository';
import { NotFoundError } from '@/shared/errors';
import { activityLogService } from '@/services/activityLog.service';
import { AuditAction } from '@/constants';
import { ISupplier } from '@/models';
import { CreateSupplierDto, UpdateSupplierDto } from './supplier.validation';
import { getPagination, buildMeta } from '@/shared/utils/pagination';

function clean<T extends { email?: string }>(dto: T): T {
  if (dto.email === '') delete dto.email;
  return dto;
}

export const supplierService = {
  async create(dto: CreateSupplierDto, actorId: string) {
    const supplier = await supplierRepository.create(clean(dto));
    await activityLogService.record({
      userId: actorId,
      action: AuditAction.SUPPLIER_CREATED,
      description: `Created supplier ${supplier.companyName}`,
      entityType: 'Supplier',
      entityId: supplier._id,
    });
    return supplier.toJSON();
  },

  async list(query: { page?: unknown; limit?: unknown } & SupplierListFilter) {
    const { page, limit, skip } = getPagination(query);
    const { items, total } = await supplierRepository.paginate(
      { search: query.search, isActive: query.isActive },
      skip,
      limit,
    );
    return { items: items.map((s) => s.toJSON()), meta: buildMeta(page, limit, total) };
  },

  async getById(id: string) {
    const supplier = await supplierRepository.findById(id);
    if (!supplier) throw new NotFoundError('Supplier');
    return supplier.toJSON();
  },

  async update(id: string, dto: UpdateSupplierDto, actorId: string) {
    const supplier = await supplierRepository.updateById(id, clean(dto) as Partial<ISupplier>);
    if (!supplier) throw new NotFoundError('Supplier');
    await activityLogService.record({
      userId: actorId,
      action: AuditAction.SUPPLIER_UPDATED,
      description: `Updated supplier ${supplier.companyName}`,
      entityType: 'Supplier',
      entityId: supplier._id,
    });
    return supplier.toJSON();
  },

  /** Soft delete (BR-9) to preserve purchase references. */
  async remove(id: string, actorId: string) {
    const supplier = await supplierRepository.updateById(id, { isActive: false });
    if (!supplier) throw new NotFoundError('Supplier');
    await activityLogService.record({
      userId: actorId,
      action: AuditAction.SUPPLIER_DELETED,
      description: `Deactivated supplier ${supplier.companyName}`,
      entityType: 'Supplier',
      entityId: supplier._id,
    });
    return supplier.toJSON();
  },
};
