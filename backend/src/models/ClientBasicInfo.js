const mongoose = require('mongoose')

const clientBasicInfoSchema = new mongoose.Schema(
  {
    clientCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    clientLegalName: {
      type: String,
      required: true,
      trim: true,
    },
    tradeName: {
      type: String,
      required: true,
      trim: true,
    },
    companyGroupName: {
      type: String,
      default: '',
      trim: true,
    },
    companyType: {
      type: String,
      required: true,
      trim: true,
    },
    financialYear: {
      type: String,
      required: true,
      trim: true,
    },
    piboCategory: {
      type: String,
      required: true,
      trim: true,
    },
    authorizedPersonName: {
      type: String,
      required: true,
      trim: true,
    },
    authorizedPersonContactNumber: {
      type: String,
      required: true,
      trim: true,
    },
    authorizedPersonEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    coordinatingPersonName: {
      type: String,
      required: true,
      trim: true,
    },
    coordinatingPersonContactNumber: {
      type: String,
      required: true,
      trim: true,
    },
    coordinatingPersonEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    wasteStream: {
      type: String,
      default: 'Plastic Waste',
      trim: true,
    },
    moduleName: {
      type: String,
      default: 'PIBO Client Registration',
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'clients_basic_info',
  },
)

module.exports = mongoose.model('ClientBasicInfo', clientBasicInfoSchema)
