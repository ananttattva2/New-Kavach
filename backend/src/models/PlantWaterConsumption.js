const mongoose = require('mongoose')

const plantWaterConsumptionSchema = new mongoose.Schema(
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
    waterSourceType: {
      type: String,
      required: true,
      trim: true,
    },
    permittedQuantity: {
      type: Number,
      required: true,
    },
    unit: {
      type: String,
      default: 'KLD',
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'plant_water_consumption',
  },
)

plantWaterConsumptionSchema.index({ clientId: 1, plantId: 1, waterSourceType: 1 }, { unique: true })

module.exports = mongoose.model('PlantWaterConsumption', plantWaterConsumptionSchema)
