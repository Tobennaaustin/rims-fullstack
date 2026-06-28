import { Schema, model, Document, Types } from "mongoose";

/**
 * Sale line item (PDR §8 `sale_items`). productName/unitPrice are snapshotted
 * so historical receipts are immutable even if the product later changes.
 */
export interface ISaleItem extends Document {
  _id: Types.ObjectId;
  sale: Types.ObjectId;
  product: Types.ObjectId;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  createdAt: Date;
  updatedAt: Date;
}

const saleItemSchema = new Schema<ISaleItem>(
  {
    sale: { type: Schema.Types.ObjectId, ref: "Sale", required: true },
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Quantity must be at least 1"],
    },
    unitPrice: { type: Number, required: true, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_d, ret) => {
        ret.id = String(ret._id);
        Reflect.deleteProperty(ret, "__v");
        return ret;
      },
    },
  },
);

saleItemSchema.index({ sale: 1 });
saleItemSchema.index({ product: 1 });

export const SaleItem = model<ISaleItem>("SaleItem", saleItemSchema);
