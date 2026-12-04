import { Schema, model, models, type Model, type Types } from "mongoose";

export interface ILoginOtp {
  userId: Types.ObjectId;
  codeHash: string;
  remember: boolean;
  attempts: number;
  expiresAt: Date;
  lastSentAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const LoginOtpSchema = new Schema<ILoginOtp>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    codeHash: { type: String, required: true },
    remember: { type: Boolean, required: true },
    attempts: { type: Number, required: true, default: 0 },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    lastSentAt: { type: Date, required: true },
  },
  { timestamps: true },
);

const LoginOtp =
  (models.LoginOtp as Model<ILoginOtp> | undefined) ??
  model<ILoginOtp>("LoginOtp", LoginOtpSchema);

export default LoginOtp;
