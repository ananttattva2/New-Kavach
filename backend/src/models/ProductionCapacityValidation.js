const mongoose = require('mongoose')

const productionCapacityValidationSchema = new mongoose.Schema(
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
    machineName: {
      type: String,
      required: true,
      trim: true,
    },
    productionOutputPerHour: {
      type: Number,
      default: null,
    },
    unit: {
      type: String,
      default: '',
      trim: true,
    },
    powerPerHourKw: {
      type: Number,
      default: null,
    },
    machineWorkingDays: {
      type: Number,
      default: null,
    },
    machineWorkingHoursPerDay: {
      type: Number,
      default: null,
    },
    totalMonthlyCapacityKg: {
      type: Number,
      default: null,
    },
    totalMonthlyCapacityMT: {
      type: Number,
      default: null,
    },
    totalElectricityConsumption: {
      type: Number,
      default: null,
    },
    consentCapacity: {
      type: Number,
      default: null,
    },
    capacityUnit: {
      type: String,
      default: '',
      trim: true,
    },
    utilizationPercentage: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'production_capacity_validation',
  },
)

productionCapacityValidationSchema.index({ clientId: 1, plantId: 1, machineName: 1 }, { unique: true })

module.exports = mongoose.model('ProductionCapacityValidation', productionCapacityValidationSchema)
