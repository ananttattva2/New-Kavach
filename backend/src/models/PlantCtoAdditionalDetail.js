const mongoose = require('mongoose')

const plantCtoAdditionalDetailSchema = new mongoose.Schema(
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
    capitalInvestmentLakhs: {
      type: Number,
      default: null,
    },
    groundWaterUsage: {
      type: Boolean,
      default: false,
    },
    consentRequirementStatus: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'plant_cto_additional_details',
  },
)

plantCtoAdditionalDetailSchema.index({ clientId: 1, plantId: 1 }, { unique: true })

module.exports = mongoose.model('PlantCtoAdditionalDetail', plantCtoAdditionalDetailSchema)
