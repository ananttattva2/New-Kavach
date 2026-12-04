const mongoose = require('mongoose')

const plantAirEmissionSchema = new mongoose.Schema(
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
    parameterName: {
      type: String,
      required: true,
      trim: true,
    },
    permissibleLimit: {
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
    collection: 'plant_air_emissions',
  },
)

plantAirEmissionSchema.index({ clientId: 1, plantId: 1, parameterName: 1 }, { unique: true })

module.exports = mongoose.model('PlantAirEmission', plantAirEmissionSchema)
