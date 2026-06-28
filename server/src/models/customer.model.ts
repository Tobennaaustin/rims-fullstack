import { Schema, model, Document, Types } from "mongoose";

export interface ICustomer extends Document {
  _id: Types.ObjectId;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  creditBalance: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const customerSchema = new Schema<ICustomer>(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      maxlength: 120,
    },
    phone: {
      type: String,
      required: [true, "Phone is required"],
      trim: true,
      maxlength: 30,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email"],
    },
    address: { type: String, trim: true, maxlength: 250 },
    creditBalance: {
      type: Number,
      default: 0,
      min: [0, "Credit balance cannot be negative"],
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

customerSchema.index({ fullName: "text", phone: "text", email: "text" });
customerSchema.index({ isActive: 1 });

export const Customer = model<ICustomer>("Customer", customerSchema);
