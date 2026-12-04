import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IPiboRegistrationFile {
  registrationId: Types.ObjectId;
  createdBy: string;
  documentKey: string;
  fileName: string;
  contentType: string;
  size: number;
  data: Buffer;
  createdAt: Date;
}

const PiboRegistrationFileSchema = new Schema<IPiboRegistrationFile>(
  {
    registrationId: { type: Schema.Types.ObjectId, required: true, index: true },
    createdBy: { type: String, required: true, index: true },
    documentKey: { type: String, required: true },
    fileName: { type: String, required: true, maxlength: 180 },
    contentType: { type: String, required: true },
    size: { type: Number, required: true, max: 10 * 1024 * 1024 },
    data: { type: Buffer, required: true, select: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

PiboRegistrationFileSchema.index({ registrationId: 1, documentKey: 1 });

const PiboRegistrationFile =
  (models.PiboRegistrationFile as Model<IPiboRegistrationFile> | undefined) ??
  model<IPiboRegistrationFile>("PiboRegistrationFile", PiboRegistrationFileSchema);

export default PiboRegistrationFile;
