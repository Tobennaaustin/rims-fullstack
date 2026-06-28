import { customerRepository, CustomerListFilter } from './customer.repository';
import { saleRepository } from '@/modules/sale/sale.repository';
import { NotFoundError } from '@/shared/errors';
import { activityLogService } from '@/services/activityLog.service';
import { AuditAction } from '@/constants';
import { ICustomer } from '@/models';
import { CreateCustomerDto, UpdateCustomerDto } from './customer.validation';
import { getPagination, buildMeta } from '@/shared/utils/pagination';

function clean<T extends { email?: string }>(dto: T): T {
  if (dto.email === '') delete dto.email;
  return dto;
}

export const customerService = {
  async create(dto: CreateCustomerDto, actorId: string) {
    const customer = await customerRepository.create(clean(dto));
    await activityLogService.record({
      userId: actorId,
      action: AuditAction.CUSTOMER_CREATED,
      description: `Created customer ${customer.fullName}`,
      entityType: 'Customer',
      entityId: customer._id,
    });
    return customer.toJSON();
  },

  async list(query: { page?: unknown; limit?: unknown } & CustomerListFilter) {
    const { page, limit, skip } = getPagination(query);
    const { items, total } = await customerRepository.paginate(
      { search: query.search, isActive: query.isActive },
      skip,
      limit,
    );
    return { items: items.map((c) => c.toJSON()), meta: buildMeta(page, limit, total) };
  },

  async getById(id: string) {
    const customer = await customerRepository.findById(id);
    if (!customer) throw new NotFoundError('Customer');
    return customer.toJSON();
  },

  /** Customer profile with paginated purchase history (FR-CUST-5). */
  async purchaseHistory(id: string, query: { page?: unknown; limit?: unknown }) {
    const customer = await customerRepository.findById(id);
    if (!customer) throw new NotFoundError('Customer');
    const { page, limit, skip } = getPagination(query);
    const { items, total } = await saleRepository.listByCustomer(id, skip, limit);
    const totalSpent = items.reduce((sum, s) => sum + s.totalAmount, 0);
    return {
      customer: customer.toJSON(),
      sales: items.map((s) => s.toJSON()),
      summary: { pageSpent: totalSpent, salesCount: total },
      meta: buildMeta(page, limit, total),
    };
  },

  async update(id: string, dto: UpdateCustomerDto, actorId: string) {
    const customer = await customerRepository.updateById(id, clean(dto) as Partial<ICustomer>);
    if (!customer) throw new NotFoundError('Customer');
    await activityLogService.record({
      userId: actorId,
      action: AuditAction.CUSTOMER_UPDATED,
      description: `Updated customer ${customer.fullName}`,
      entityType: 'Customer',
      entityId: customer._id,
    });
    return customer.toJSON();
  },

  /** Soft delete (BR-9) to preserve sale references. */
  async remove(id: string, actorId: string) {
    const customer = await customerRepository.updateById(id, { isActive: false });
    if (!customer) throw new NotFoundError('Customer');
    await activityLogService.record({
      userId: actorId,
      action: AuditAction.CUSTOMER_DELETED,
      description: `Deactivated customer ${customer.fullName}`,
      entityType: 'Customer',
      entityId: customer._id,
    });
    return customer.toJSON();
  },
};
