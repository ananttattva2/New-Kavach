import { Schema, model, models, type Model } from "mongoose";
import { USER_ROLES, type UserRole } from "@/lib/roles";
import { PERMISSION_IDS, type PermissionId } from "@/lib/permissions";

export interface IUserInvite {
  name: string;
  email: string;
  role: UserRole;
  permissions: PermissionId[];
  supplierName?: string;
  tokenHash: string;
  expiresAt: Date;
  acceptedAt: Date | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserInviteSchema = new Schema<IUserInvite>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, required: true, enum: USER_ROLES },
    permissions: { type: [String], enum: PERMISSION_IDS, required: true },
    supplierName: { type: String, trim: true, maxlength: 200 },
    tokenHash: { type: String, required: true, unique: true, select: false },
    expiresAt: { type: Date, required: true, index: true },
    acceptedAt: { type: Date, default: null },
    createdBy: { type: String, required: true },
  },
  { timestamps: true },
);

UserInviteSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { acceptedAt: null } },
);

const UserInvite = (models.UserInvite as Model<IUserInvite> | undefined)
  ?? model<IUserInvite>("UserInvite", UserInviteSchema);

export default UserInvite;
