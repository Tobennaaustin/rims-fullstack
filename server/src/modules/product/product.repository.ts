import { ClientSession, FilterQuery, PipelineStage } from 'mongoose';
import { Product, IProduct } from '@/models';

export interface ProductListFilter {
  search?: string;
  category?: string;
  isActive?: boolean;
}

export const productRepository = {
  create(data: Partial<IProduct>, session?: ClientSession) {
    return Product.create([data], session ? { session } : {}).then(
      (docs) => docs[0],
    );
  },

  findById(id: string, session?: ClientSession) {
    const q = Product.findById(id);
    if (session) q.session(session);
    return q;
  },

  findByNameAndCategory(name: string, category: string) {
    return Product.findOne({ name, category });
  },

  async paginate(filter: ProductListFilter, skip: number, limit: number) {
    const match: FilterQuery<IProduct> = {};
    if (filter.category) match.category = filter.category;
    if (typeof filter.isActive === "boolean") match.isActive = filter.isActive;
    if (filter.search) {
      const rx = new RegExp(filter.search, "i");
      match.$or = [{ name: rx }, { category: rx }, { description: rx }];
    }
    const dataPipeline: PipelineStage[] = [
      { $match: match },
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: "inventories",
          localField: "_id",
          foreignField: "product",
          as: "inv",
        },
      },
      {
        $addFields: {
          id: { $toString: "$_id" },
          quantityInStock: {
            $ifNull: [{ $arrayElemAt: ["$inv.quantityInStock", 0] }, 0],
          },
        },
      },
      { $project: { inv: 0, __v: 0 } },
    ];
    const [items, total] = await Promise.all([
      Product.aggregate(dataPipeline),
      Product.countDocuments(match),
    ]);
    return { items, total };
  },
  listCategories() {
    return Product.distinct("category");
  },

  updateById(id: string, update: Partial<IProduct>) {
    return Product.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    });
  },
};
