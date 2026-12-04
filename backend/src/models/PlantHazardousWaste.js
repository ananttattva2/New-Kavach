const mongoose = require('mongoose')

const plantHazardousWasteSchema = new mongoose.Schema(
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
    wasteName: {
      type: String,
      required: true,
      trim: true,
    },
    facilityOrModeOfDisposal: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    unit: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'plant_hazardous_waste',
  },
)

plantHazardousWasteSchema.index({ clientId: 1, plantId: 1, wasteName: 1 }, { unique: true })

module.exports = mongoose.model('PlantHazardousWaste', plantHazardousWasteSchema)
