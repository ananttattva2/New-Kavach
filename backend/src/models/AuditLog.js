const mongoose = require('mongoose')

const auditLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    email: {
      type: String,
      default: null,
      lowercase: true,
      trim: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'LOGIN_SUCCESS',
        'LOGIN_FAILURE',
        'TOKEN_REFRESH',
        'LOGOUT',
        'COMPANY_BASIC_INFO_CREATED',
        'COMPANY_BASIC_INFO_UPDATED',
        'COMPANY_ADDRESS_ADDED',
        'COMPANY_DOCUMENT_UPLOADED',
        'COMPANY_MSME_ADDED',
        'PLANT_CREATED',
        'PLANT_AUTHORIZATION_ADDED',
        'PLANT_CAPACITY_UPDATED',
        'PLANT_WATER_ENTRY_ADDED',
        'PLANT_HAZARDOUS_WASTE_ADDED',
      ],
    },
    status: {
      type: String,
      required: true,
      enum: ['SUCCESS', 'FAILURE'],
    },
    ipAddress: {
      type: String,
      default: null,
    },
    userAgent: {
      type: String,
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'audit_logs',
  },
)

module.exports = mongoose.model('AuditLog', auditLogSchema)
