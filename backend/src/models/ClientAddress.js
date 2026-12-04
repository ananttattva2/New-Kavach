const mongoose = require('mongoose')

const clientAddressSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientBasicInfo',
      required: true,
      index: true,
    },
    addressType: {
      type: String,
      required: true,
      enum: ['RegisteredOffice', 'CommunicationOffice'],
    },
    addressLine1: {
      type: String,
      required: true,
      trim: true,
    },
    addressLine2: {
      type: String,
      default: '',
      trim: true,
    },
    addressLine3: {
      type: String,
      default: '',
      trim: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    pincode: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'client_addresses',
  },
)

clientAddressSchema.index({ clientId: 1, addressType: 1 }, { unique: true })

module.exports = mongoose.model('ClientAddress', clientAddressSchema)
