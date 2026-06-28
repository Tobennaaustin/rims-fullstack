import { Schema, model, Document, Types } from "mongoose";
import { PaymentMethod, PAYMENT_METHODS } from "@/constants";

/** Sale header (PDR §8 `sales`). Line items live in the SaleItem collection. */
export interface ISale extends Document {
  _id: Types.ObjectId;
  receiptNo: string;
  customer?: Types.ObjectId | null;
  soldBy: Types.ObjectId;
  subTotal: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  amountPaid: number;
  changeGiven: number;
  paymentMethod: PaymentMethod;
  saleDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

const saleSchema = new Schema<ISale>(
  {
    receiptNo: { type: String, required: true, unique: true, trim: true },
    customer: { type: Schema.Types.ObjectId, ref: "Customer", default: null },
    soldBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    subTotal: { type: Number, required: true, min: 0 },
    vatRate: { type: Number, required: true, min: 0 },
    vatAmount: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, required: true, min: 0 },
    changeGiven: { type: Number, required: true, min: 0, default: 0 },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
    saleDate: { type: Date, default: Date.now },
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

saleSchema.index({ saleDate: -1 });
saleSchema.index({ customer: 1 });
saleSchema.index({ soldBy: 1 });

export const Sale = model<ISale>("Sale", saleSchema);
