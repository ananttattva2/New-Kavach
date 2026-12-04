import { Schema, model, models, type Model } from "mongoose";
import { USER_ROLES, type UserRole } from "@/lib/roles";
import { PERMISSION_IDS, type PermissionId } from "@/lib/permissions";

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  permissions?: PermissionId[];
  supplierName?: string;
  isActive: boolean;
  skipOtpOnFirstSignIn?: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, required: true, enum: USER_ROLES },
    permissions: { type: [String], enum: PERMISSION_IDS, default: undefined },
    supplierName: { type: String, trim: true, maxlength: 200 },
    isActive: { type: Boolean, default: true },
    skipOtpOnFirstSignIn: { type: Boolean, default: false },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

const User = (models.User as Model<IUser> | undefined) ?? model<IUser>("User", UserSchema);

export default User;
