const ApiError = require('../utils/ApiError')
const asyncHandler = require('../utils/asyncHandler')
const ClientBasicInfo = require('../models/ClientBasicInfo')
const ClientPlant = require('../models/ClientPlant')
const PlantAuthorization = require('../models/PlantAuthorization')
const PlantProductionCapacity = require('../models/PlantProductionCapacity')
const ProductionCapacityValidation = require('../models/ProductionCapacityValidation')
const PlantCtoAdditionalDetail = require('../models/PlantCtoAdditionalDetail')
const PlantWaterConsumption = require('../models/PlantWaterConsumption')
const PlantAirEmission = require('../models/PlantAirEmission')
const PlantHazardousWaste = require('../models/PlantHazardousWaste')
const { createAuditLog } = require('../services/auditService')
const { uploadBufferToCloudinary } = require('../services/fileStorageService')
const {
  assertValidAuthorizationPayload,
  assertValidClientId,
  assertValidPlantPayload,
  assertValidRows,
} = require('../utils/plantValidation')

const AUTHORIZATION_TYPES = ['CTE', 'CTO/CCA']

const buildRequestMetadata = (req) => ({
  ipAddress: req.ip,
  userAgent: req.get('user-agent') || 'Unknown user agent',
})

const ensureClientExists = async (clientId) => {
  const client = await ClientBasicInfo.findById(clientId)

  if (!client) {
    throw new ApiError(404, 'Client record not found')
  }

  return client
}

const serializePlantModule = async (clientId) => {
  const [client, plants, authorizations, productionCapacities, capacityValidations, ctoAdditionalDetails, waterConsumption, airEmissions, hazardousWaste] =
    await Promise.all([
      ClientBasicInfo.findById(clientId).populate('createdBy', 'name email role'),
      ClientPlant.find({ clientId }).sort({ createdAt: 1 }).populate('createdBy', 'name email role'),
      PlantAuthorization.find({ clientId }).sort({ createdAt: 1 }).populate('uploadedBy', 'name email role'),
      PlantProductionCapacity.find({ clientId }).sort({ createdAt: 1 }),
      ProductionCapacityValidation.find({ clientId }).sort({ createdAt: 1 }),
      PlantCtoAdditionalDetail.find({ clientId }).sort({ createdAt: 1 }),
      PlantWaterConsumption.find({ clientId }).sort({ createdAt: 1 }),
      PlantAirEmission.find({ clientId }).sort({ createdAt: 1 }),
      PlantHazardousWaste.find({ clientId }).sort({ createdAt: 1 }),
    ])

  if (!client) {
    throw new ApiError(404, 'Client record not found')
  }

  return {
    client,
    plants,
    authorizations,
    productionCapacities,
    capacityValidations,
    ctoAdditionalDetails,
    waterConsumption,
    airEmissions,
    hazardousWaste,
  }
}

const ensureAuthorizationRows = async (clientId, plantId) => {
  await Promise.all(
    AUTHORIZATION_TYPES.map((authorizationType) =>
      PlantAuthorization.findOneAndUpdate(
        { clientId, plantId, authorizationType },
        {
          clientId,
          plantId,
          authorizationType,
        },
        {
          returnDocument: 'after',
          upsert: true,
          setDefaultsOnInsert: true,
        },
      ),
    ),
  )
}

const createPlants = asyncHandler(async (req, res) => {
  const { clientId, plants = [] } = req.body
  assertValidClientId(clientId)
  assertValidRows(plants, assertValidPlantPayload, 'Provide at least one plant entry')
  const client = await ensureClientExists(clientId)

  const savedPlants = []

  for (const plant of plants) {
    const payload = {
      clientId,
      plantName: plant.plantName.trim(),
      plantAddress: plant.plantAddress.trim(),
      state: plant.state.trim(),
      city: plant.city.trim(),
      pincode: plant.pincode.trim(),
      createdBy: req.user._id,
    }

    const savedPlant = plant.id || plant._id
      ? await ClientPlant.findOneAndUpdate(
          { _id: plant.id || plant._id, clientId },
          payload,
          {
            returnDocument: 'after',
            runValidators: true,
          },
        )
      : await ClientPlant.create(payload)

    if (!savedPlant) {
      throw new ApiError(404, 'Plant record not found for update')
    }

    await ensureAuthorizationRows(clientId, savedPlant._id)
    savedPlants.push(savedPlant)
  }

  await createAuditLog({
    user: req.user._id,
    email: req.user.email,
    action: 'PLANT_CREATED',
    status: 'SUCCESS',
    ...buildRequestMetadata(req),
    metadata: {
      clientId,
      clientCode: client.clientCode,
      plantCount: savedPlants.length,
    },
  })

  const bundle = await serializePlantModule(clientId)

  res.status(201).json({
    message: 'Plant locations saved successfully',
    ...bundle,
  })
})

const getPlantModuleData = asyncHandler(async (req, res) => {
  const bundle = await serializePlantModule(req.params.clientId)

  res.status(200).json({
    message: 'Plant authorization data retrieved successfully',
    ...bundle,
  })
})

const addPlantAuthorizations = asyncHandler(async (req, res) => {
  const payload = req.body
  assertValidAuthorizationPayload(payload)
  const client = await ensureClientExists(payload.clientId)
  const plant = await ClientPlant.findOne({ _id: payload.plantId, clientId: payload.clientId })

  if (!plant) {
    throw new ApiError(404, 'Plant record not found')
  }

  let uploadFields = {}

  if (req.file) {
    const uploadResult = await uploadBufferToCloudinary(req.file.buffer, {
      public_id: `${client.clientCode}-${plant.plantName.replace(/\s+/g, '-').toLowerCase()}-${payload.authorizationType.toLowerCase()}`,
      overwrite: true,
    })

    uploadFields = {
      documentUrl: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      storageProvider: 'Cloudinary',
      uploadedBy: req.user._id,
    }
  }

  const authorization = await PlantAuthorization.findOneAndUpdate(
    {
      clientId: payload.clientId,
      plantId: payload.plantId,
      authorizationType: payload.authorizationType,
    },
    {
      clientId: payload.clientId,
      plantId: payload.plantId,
      authorizationType: payload.authorizationType,
      industryType: payload.industryType?.trim() || '',
      category: payload.category?.trim() || '',
      consentNumber: payload.consentNumber?.trim() || '',
      issueDate: payload.issueDate || null,
      validUpto: payload.validUpto || null,
      plantLocationText: payload.plantLocationText?.trim() || plant.plantAddress,
      factoryHeadName: payload.factoryHeadName?.trim() || '',
      factoryHeadContact: payload.factoryHeadContact?.trim() || '',
      factoryHeadEmail: payload.factoryHeadEmail?.trim().toLowerCase() || '',
      ...uploadFields,
    },
    {
      returnDocument: 'after',
      upsert: true,
      runValidators: true,
    },
  )

  await createAuditLog({
    user: req.user._id,
    email: req.user.email,
    action: 'PLANT_AUTHORIZATION_ADDED',
    status: 'SUCCESS',
    ...buildRequestMetadata(req),
    metadata: {
      clientId: client._id.toString(),
      clientCode: client.clientCode,
      plantId: plant._id.toString(),
      plantName: plant.plantName,
      authorizationType: payload.authorizationType,
    },
  })

  res.status(201).json({
    message: 'Authorization entry saved successfully',
    authorization,
  })
})

const upsertRowsByKey = async ({ items, Model, clientId, rowMapper, uniqueKeys }) => {
  const savedRows = []

  for (const item of items) {
    const payload = rowMapper(item)
    const filter = uniqueKeys.reduce((result, key) => {
      result[key] = payload[key]
      return result
    }, {})

    const savedRow = await Model.findOneAndUpdate(filter, payload, {
      returnDocument: 'after',
      upsert: true,
      runValidators: true,
    })

    savedRows.push(savedRow)
  }

  return savedRows
}

const addProductionCapacityEntries = asyncHandler(async (req, res) => {
  const { clientId, items = [] } = req.body
  assertValidClientId(clientId)
  assertValidRows(items, (item) => {
    if (!item.plantId || !item.productName || item.quantity === undefined || item.quantity === '') {
      throw new ApiError(400, 'plantId, productName, and quantity are required for production capacity')
    }
  }, 'Provide at least one production capacity row')
  const client = await ensureClientExists(clientId)

  const entries = await upsertRowsByKey({
    items,
    Model: PlantProductionCapacity,
    uniqueKeys: ['clientId', 'plantId', 'authorizationStage', 'productName'],
    rowMapper: (item) => ({
      clientId,
      plantId: item.plantId,
      productName: item.productName.trim(),
      authorizationStage: item.authorizationStage?.trim() || 'CTE',
      quantity: Number(item.quantity),
      unit: item.unit?.trim() || 'MT per month',
    }),
  })

  await createAuditLog({
    user: req.user._id,
    email: req.user.email,
    action: 'PLANT_CAPACITY_UPDATED',
    status: 'SUCCESS',
    ...buildRequestMetadata(req),
    metadata: {
      clientId,
      clientCode: client.clientCode,
      rowCount: entries.length,
      module: 'production-capacity',
    },
  })

  res.status(201).json({ message: 'Production capacity entries saved successfully', items: entries })
})

const addCapacityValidationEntries = asyncHandler(async (req, res) => {
  const { clientId, items = [] } = req.body
  assertValidClientId(clientId)
  assertValidRows(items, (item) => {
    if (!item.plantId || !item.machineName) {
      throw new ApiError(400, 'plantId and machineName are required for capacity validation')
    }
  }, 'Provide at least one capacity validation row')
  const client = await ensureClientExists(clientId)

  const entries = await upsertRowsByKey({
    items,
    Model: ProductionCapacityValidation,
    uniqueKeys: ['clientId', 'plantId', 'machineName'],
    rowMapper: (item) => ({
      clientId,
      plantId: item.plantId,
      machineName: item.machineName.trim(),
      productionOutputPerHour: item.productionOutputPerHour ? Number(item.productionOutputPerHour) : null,
      unit: item.unit?.trim() || '',
      powerPerHourKw: item.powerPerHourKw ? Number(item.powerPerHourKw) : null,
      machineWorkingDays: item.machineWorkingDays ? Number(item.machineWorkingDays) : null,
      machineWorkingHoursPerDay: item.machineWorkingHoursPerDay ? Number(item.machineWorkingHoursPerDay) : null,
      totalMonthlyCapacityKg: item.totalMonthlyCapacityKg ? Number(item.totalMonthlyCapacityKg) : null,
      totalMonthlyCapacityMT: item.totalMonthlyCapacityMT ? Number(item.totalMonthlyCapacityMT) : null,
      totalElectricityConsumption: item.totalElectricityConsumption ? Number(item.totalElectricityConsumption) : null,
      consentCapacity: item.consentCapacity ? Number(item.consentCapacity) : null,
      capacityUnit: item.capacityUnit?.trim() || '',
      utilizationPercentage: item.utilizationPercentage ? Number(item.utilizationPercentage) : null,
    }),
  })

  await createAuditLog({
    user: req.user._id,
    email: req.user.email,
    action: 'PLANT_CAPACITY_UPDATED',
    status: 'SUCCESS',
    ...buildRequestMetadata(req),
    metadata: {
      clientId,
      clientCode: client.clientCode,
      rowCount: entries.length,
      module: 'capacity-validation',
    },
  })

  res.status(201).json({ message: 'Capacity validation entries saved successfully', items: entries })
})

const addCtoAdditionalDetails = asyncHandler(async (req, res) => {
  const { clientId, items = [] } = req.body
  assertValidClientId(clientId)
  assertValidRows(items, (item) => {
    if (!item.plantId) {
      throw new ApiError(400, 'plantId is required for CTO / CCA additional details')
    }
  }, 'Provide at least one CTO / CCA detail row')
  const client = await ensureClientExists(clientId)

  const entries = await upsertRowsByKey({
    items,
    Model: PlantCtoAdditionalDetail,
    uniqueKeys: ['clientId', 'plantId'],
    rowMapper: (item) => ({
      clientId,
      plantId: item.plantId,
      capitalInvestmentLakhs: item.capitalInvestmentLakhs ? Number(item.capitalInvestmentLakhs) : null,
      groundWaterUsage: Boolean(item.groundWaterUsage),
      consentRequirementStatus: item.consentRequirementStatus?.trim() || '',
    }),
  })

  await createAuditLog({
    user: req.user._id,
    email: req.user.email,
    action: 'PLANT_CAPACITY_UPDATED',
    status: 'SUCCESS',
    ...buildRequestMetadata(req),
    metadata: {
      clientId,
      clientCode: client.clientCode,
      rowCount: entries.length,
      module: 'cto-additional-details',
    },
  })

  res.status(201).json({ message: 'CTO / CCA additional details saved successfully', items: entries })
})

const addWaterConsumptionEntries = asyncHandler(async (req, res) => {
  const { clientId, items = [] } = req.body
  assertValidClientId(clientId)
  assertValidRows(items, (item) => {
    if (!item.plantId || !item.waterSourceType || item.permittedQuantity === undefined || item.permittedQuantity === '') {
      throw new ApiError(400, 'plantId, waterSourceType, and permittedQuantity are required for water entries')
    }
  }, 'Provide at least one water consumption row')
  const client = await ensureClientExists(clientId)

  const entries = await upsertRowsByKey({
    items,
    Model: PlantWaterConsumption,
    uniqueKeys: ['clientId', 'plantId', 'waterSourceType'],
    rowMapper: (item) => ({
      clientId,
      plantId: item.plantId,
      waterSourceType: item.waterSourceType.trim(),
      permittedQuantity: Number(item.permittedQuantity),
      unit: item.unit?.trim() || 'KLD',
    }),
  })

  await createAuditLog({
    user: req.user._id,
    email: req.user.email,
    action: 'PLANT_WATER_ENTRY_ADDED',
    status: 'SUCCESS',
    ...buildRequestMetadata(req),
    metadata: {
      clientId,
      clientCode: client.clientCode,
      rowCount: entries.length,
    },
  })

  res.status(201).json({ message: 'Water consumption entries saved successfully', items: entries })
})

const addAirEmissionEntries = asyncHandler(async (req, res) => {
  const { clientId, items = [] } = req.body
  assertValidClientId(clientId)
  assertValidRows(items, (item) => {
    if (!item.plantId || !item.parameterName || item.permissibleLimit === undefined || item.permissibleLimit === '') {
      throw new ApiError(400, 'plantId, parameterName, and permissibleLimit are required for air emission rows')
    }
  }, 'Provide at least one air emission row')
  const client = await ensureClientExists(clientId)

  const entries = await upsertRowsByKey({
    items,
    Model: PlantAirEmission,
    uniqueKeys: ['clientId', 'plantId', 'parameterName'],
    rowMapper: (item) => ({
      clientId,
      plantId: item.plantId,
      parameterName: item.parameterName.trim(),
      permissibleLimit: Number(item.permissibleLimit),
      unit: item.unit?.trim() || '',
    }),
  })

  await createAuditLog({
    user: req.user._id,
    email: req.user.email,
    action: 'PLANT_CAPACITY_UPDATED',
    status: 'SUCCESS',
    ...buildRequestMetadata(req),
    metadata: {
      clientId,
      clientCode: client.clientCode,
      rowCount: entries.length,
      module: 'air-emission',
    },
  })

  res.status(201).json({ message: 'Air emission entries saved successfully', items: entries })
})

const addHazardousWasteEntries = asyncHandler(async (req, res) => {
  const { clientId, items = [] } = req.body
  assertValidClientId(clientId)
  assertValidRows(items, (item) => {
    if (!item.plantId || !item.wasteName || !item.facilityOrModeOfDisposal || item.quantity === undefined || item.quantity === '') {
      throw new ApiError(400, 'plantId, wasteName, disposal mode, and quantity are required for hazardous waste rows')
    }
  }, 'Provide at least one hazardous waste row')
  const client = await ensureClientExists(clientId)

  const entries = await upsertRowsByKey({
    items,
    Model: PlantHazardousWaste,
    uniqueKeys: ['clientId', 'plantId', 'wasteName'],
    rowMapper: (item) => ({
      clientId,
      plantId: item.plantId,
      wasteName: item.wasteName.trim(),
      facilityOrModeOfDisposal: item.facilityOrModeOfDisposal.trim(),
      quantity: Number(item.quantity),
      unit: item.unit?.trim() || '',
    }),
  })

  await createAuditLog({
    user: req.user._id,
    email: req.user.email,
    action: 'PLANT_HAZARDOUS_WASTE_ADDED',
    status: 'SUCCESS',
    ...buildRequestMetadata(req),
    metadata: {
      clientId,
      clientCode: client.clientCode,
      rowCount: entries.length,
    },
  })

  res.status(201).json({ message: 'Hazardous waste entries saved successfully', items: entries })
})

module.exports = {
  addAirEmissionEntries,
  addCapacityValidationEntries,
  addCtoAdditionalDetails,
  addHazardousWasteEntries,
  addPlantAuthorizations,
  addProductionCapacityEntries,
  addWaterConsumptionEntries,
  createPlants,
  getPlantModuleData,
}
