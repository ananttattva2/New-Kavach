const mongoose = require('mongoose')

const plantAuthorizationSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientBasicInfo',
      required: true,
      index: true,
    },
    plantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientPlant',
      required: true,
      index: true,
    },
    authorizationType: {
      type: String,
      required: true,
      enum: ['CTE', 'CTO', 'CCA', 'CTO/CCA'],
    },
    industryType: {
      type: String,
      default: '',
      trim: true,
    },
    category: {
      type: String,
      default: '',
      trim: true,
    },
    consentNumber: {
      type: String,
      default: '',
      trim: true,
    },
    issueDate: {
      type: Date,
      default: null,
    },
    validUpto: {
      type: Date,
      default: null,
    },
    plantLocationText: {
      type: String,
      default: '',
      trim: true,
    },
    factoryHeadName: {
      type: String,
      default: '',
      trim: true,
    },
    factoryHeadContact: {
      type: String,
      default: '',
      trim: true,
    },
    factoryHeadEmail: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    documentUrl: {
      type: String,
      default: '',
      trim: true,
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
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'plant_authorizations',
  },
)

plantAuthorizationSchema.index({ clientId: 1, plantId: 1, authorizationType: 1 }, { unique: true })

module.exports = mongoose.model('PlantAuthorization', plantAuthorizationSchema)
