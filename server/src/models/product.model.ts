import { Schema, model, Document, Types } from "mongoose";

export interface IProduct extends Document {
  _id: Types.ObjectId;
  name: string;
  category: string;
  description?: string;
  sellingPrice: number;
  costPrice: number;
  imageUrl?: string;
  reorderLevel: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      maxlength: 60,
      index: true,
    },
    description: { type: String, trim: true, maxlength: 500 },
    sellingPrice: {
      type: Number,
      required: [true, "Selling price is required"],
      min: [0, "Selling price must be positive"],
    },
    costPrice: {
      type: Number,
      required: [true, "Cost price is required"],
      min: [0, "Cost price must be positive"],
    },
    imageUrl: { type: String, trim: true },
    reorderLevel: {
      type: Number,
      default: 5,
      min: [0, "Reorder level cannot be negative"],
    },
    isActive: { type: Boolean, default: true },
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

// Unique product name within a category; text search across name + category.
productSchema.index({ name: 1, category: 1 }, { unique: true });
productSchema.index({ name: "text", category: "text", description: "text" });
productSchema.index({ isActive: 1 });

export const Product = model<IProduct>("Product", productSchema);
