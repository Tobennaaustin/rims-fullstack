import { Schema, model, Document, Types } from "mongoose";

export interface IPurchaseItem {
  product: Types.ObjectId;
  productName: string;
  quantity: number;
  unitCost: number;
  subtotal: number;
}

/** Stock-replenishment transaction (PDR §8 `purchases`). Items embedded. */
export interface IPurchase extends Document {
  _id: Types.ObjectId;
  supplier: Types.ObjectId;
  receivedBy: Types.ObjectId;
  items: IPurchaseItem[];
  totalAmount: number;
  purchaseDate: Date;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}

const purchaseItemSchema = new Schema<IPurchaseItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitCost: { type: Number, required: true, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const purchaseSchema = new Schema<IPurchase>(
  {
    supplier: { type: Schema.Types.ObjectId, ref: "Supplier", required: true },
    receivedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    items: {
      type: [purchaseItemSchema],
      validate: [
        (v: unknown[]) => v.length > 0,
        "A purchase needs at least one item",
      ],
    },
    totalAmount: { type: Number, required: true, min: 0 },
    purchaseDate: { type: Date, default: Date.now },
    note: { type: String, trim: true, maxlength: 250 },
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

purchaseSchema.index({ supplier: 1 });
purchaseSchema.index({ purchaseDate: -1 });

export const Purchase = model<IPurchase>("Purchase", purchaseSchema);
