const mongoose = require('mongoose')

const clientDocumentSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientBasicInfo',
      required: true,
      index: true,
    },
    documentType: {
      type: String,
      required: true,
      enum: [
        'GST Certificate',
        'CIN Document',
        'PAN Card',
        'Factory License',
        'EPR Certificate',
        'IEC Certificate',
        'DIC DCSSI Certificate',
      ],
    },
    certificateNumber: {
      type: String,
      default: '',
      trim: true,
    },
    certificateDate: {
      type: Date,
      default: null,
    },
    documentUrl: {
      type: String,
      required: true,
      trim: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    storageProvider: {
      type: String,
      default: 'Cloudinary',
      trim: true,
    },
    publicId: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'client_documents',
  },
)

clientDocumentSchema.index({ clientId: 1, documentType: 1 }, { unique: true })

module.exports = mongoose.model('ClientDocument', clientDocumentSchema)
