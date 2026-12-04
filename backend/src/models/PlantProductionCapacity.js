const mongoose = require('mongoose')

const plantProductionCapacitySchema = new mongoose.Schema(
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
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    authorizationStage: {
      type: String,
      enum: ['CTE', 'CTO/CCA'],
      default: 'CTE',
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    unit: {
      type: String,
      default: 'MT per month',
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'plant_production_capacity',
  },
)

plantProductionCapacitySchema.index(
  { clientId: 1, plantId: 1, authorizationStage: 1, productName: 1 },
  { unique: true },
)

module.exports = mongoose.model('PlantProductionCapacity', plantProductionCapacitySchema)
