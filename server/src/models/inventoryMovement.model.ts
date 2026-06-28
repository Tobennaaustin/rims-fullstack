import { Schema, model, Document, Types } from "mongoose";
import { MovementType } from "@/constants";

/**
 * Append-only stock ledger. Satisfies FR-INV-2 (Inventory History) and
 * FR-INV-3 (Stock Movement Logs). Each record captures the signed change and
 * the resulting balance, giving a fully auditable stock trail per product.
 */
export interface IInventoryMovement extends Document {
  _id: Types.ObjectId;
  product: Types.ObjectId;
  type: MovementType;
  quantity: number; // signed: +stock-in, -sale, +/- adjustment
  balanceAfter: number;
  reason?: string;
  reference?: string; // e.g. sale receipt no or purchase id
  performedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const movementSchema = new Schema<IInventoryMovement>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    type: { type: String, enum: Object.values(MovementType), required: true },
    quantity: { type: Number, required: true },
    balanceAfter: { type: Number, required: true, min: 0 },
    reason: { type: String, trim: true, maxlength: 200 },
    reference: { type: String, trim: true },
    performedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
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

movementSchema.index({ product: 1, createdAt: -1 });
movementSchema.index({ type: 1 });

export const InventoryMovement = model<IInventoryMovement>(
  "InventoryMovement",
  movementSchema,
);
