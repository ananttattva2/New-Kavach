const mongoose = require('mongoose')

const clientMsmeDetailSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientBasicInfo',
      required: true,
      index: true,
    },
    year: {
      type: String,
      required: true,
      trim: true,
    },
    msmeStatus: {
      type: String,
      required: true,
      trim: true,
    },
    majorActivity: {
      type: String,
      required: true,
      trim: true,
    },
    udyamNumber: {
      type: String,
      required: true,
      trim: true,
    },
    turnover: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'client_msme_details',
  },
)

clientMsmeDetailSchema.index({ clientId: 1, year: 1 }, { unique: true })

module.exports = mongoose.model('ClientMsmeDetail', clientMsmeDetailSchema)
