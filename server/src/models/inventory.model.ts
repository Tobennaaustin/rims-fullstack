import { Schema, model, Document, Types } from "mongoose";

export interface IInventory extends Document {
  _id: Types.ObjectId;
  product: Types.ObjectId;
  quantityInStock: number;
  lastUpdated: Date;
  createdAt: Date;
  updatedAt: Date;
}

const inventorySchema = new Schema<IInventory>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      unique: true,
    },
    // Hard invariant (BR-2): stock can never be negative.
    quantityInStock: {
      type: Number,
      required: true,
      default: 0,
      min: [0, "Stock cannot be negative"],
    },
    lastUpdated: { type: Date, default: Date.now },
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

inventorySchema.index({ quantityInStock: 1 });

export const Inventory = model<IInventory>("Inventory", inventorySchema);
