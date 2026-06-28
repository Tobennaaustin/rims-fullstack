import { Schema, model, Document, Types } from "mongoose";

export interface ISupplier extends Document {
  _id: Types.ObjectId;
  companyName: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const supplierSchema = new Schema<ISupplier>(
  {
    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      maxlength: 120,
    },
    contactPerson: {
      type: String,
      required: [true, "Contact person is required"],
      trim: true,
      maxlength: 100,
    },
    phone: {
      type: String,
      required: [true, "Phone is required"],
      trim: true,
      maxlength: 30,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email"],
    },
    address: { type: String, trim: true, maxlength: 250 },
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

supplierSchema.index({ companyName: 1 });
supplierSchema.index({
  companyName: "text",
  contactPerson: "text",
  phone: "text",
});
supplierSchema.index({ isActive: 1 });

export const Supplier = model<ISupplier>("Supplier", supplierSchema);
