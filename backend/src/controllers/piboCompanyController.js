const ApiError = require('../utils/ApiError')
const asyncHandler = require('../utils/asyncHandler')
const ClientAddress = require('../models/ClientAddress')
const ClientBasicInfo = require('../models/ClientBasicInfo')
const ClientDocument = require('../models/ClientDocument')
const ClientMsmeDetail = require('../models/ClientMsmeDetail')
const ClientPlant = require('../models/ClientPlant')
const { createAuditLog } = require('../services/auditService')
const { getNextClientCode } = require('../services/counterService')
const { uploadBufferToCloudinary } = require('../services/fileStorageService')
const {
  assertValidAddressPayload,
  assertValidCompanyBasicInfoPayload,
  assertValidDocumentPayload,
  assertValidMsmePayload,
} = require('../utils/piboValidation')

const buildRequestMetadata = (req) => ({
  ipAddress: req.ip,
  userAgent: req.get('user-agent') || 'Unknown user agent',
})

const sanitizeBasicInfoPayload = (payload) => ({
  clientLegalName: payload.clientLegalName?.trim(),
  tradeName: payload.tradeName?.trim(),
  companyGroupName: payload.companyGroupName?.trim() || '',
  companyType: payload.companyType?.trim(),
  financialYear: payload.financialYear?.trim(),
  piboCategory: payload.piboCategory?.trim(),
  authorizedPersonName: payload.authorizedPersonName?.trim(),
  authorizedPersonContactNumber: payload.authorizedPersonContactNumber?.trim(),
  authorizedPersonEmail: payload.authorizedPersonEmail?.trim().toLowerCase(),
  coordinatingPersonName: payload.coordinatingPersonName?.trim(),
  coordinatingPersonContactNumber: payload.coordinatingPersonContactNumber?.trim(),
  coordinatingPersonEmail: payload.coordinatingPersonEmail?.trim().toLowerCase(),
})

const serializeClientBundle = async (clientId) => {
  const [client, addresses, documents, msmeDetails] = await Promise.all([
    ClientBasicInfo.findById(clientId).populate('createdBy', 'name email role'),
    ClientAddress.find({ clientId }).sort({ createdAt: 1 }),
    ClientDocument.find({ clientId }).sort({ createdAt: 1 }).populate('uploadedBy', 'name email role'),
    ClientMsmeDetail.find({ clientId }).sort({ year: -1 }),
  ])

  if (!client) {
    throw new ApiError(404, 'Client record not found')
  }

  return {
    client,
    addresses,
    documents,
    msmeDetails,
  }
}

const createCompanyBasicInfo = asyncHandler(async (req, res) => {
  assertValidCompanyBasicInfoPayload(req.body)

  const payload = sanitizeBasicInfoPayload(req.body)
  const clientCode = await getNextClientCode()

  const client = await ClientBasicInfo.create({
    ...payload,
    clientCode,
    createdBy: req.user._id,
  })

  await createAuditLog({
    user: req.user._id,
    email: req.user.email,
    action: 'COMPANY_BASIC_INFO_CREATED',
    status: 'SUCCESS',
    ...buildRequestMetadata(req),
    metadata: {
      clientId: client._id.toString(),
      clientCode: client.clientCode,
      wasteStream: 'Plastic Waste',
      moduleName: 'PIBO Client Registration',
    },
  })

  res.status(201).json({
    message: 'Company basic info created successfully',
    client,
  })
})

const getCompanyBasicInfo = asyncHandler(async (req, res) => {
  const bundle = await serializeClientBundle(req.params.clientId)

  res.status(200).json({
    message: 'Company onboarding data retrieved successfully',
    ...bundle,
  })
})

const listCompanyBasicInfo = asyncHandler(async (_req, res) => {
  const clients = await ClientBasicInfo.find({
    wasteStream: 'Plastic Waste',
    moduleName: 'PIBO Client Registration',
  })
    .sort({ updatedAt: -1 })
    .populate('createdBy', 'name email role')

  if (clients.length === 0) {
    res.status(200).json({
      message: 'PIBO clients retrieved successfully',
      clients: [],
    })
    return
  }

  const clientIds = clients.map((client) => client._id)
  const [addresses, documents, msmeDetails, plants] = await Promise.all([
    ClientAddress.find({ clientId: { $in: clientIds } }),
    ClientDocument.find({ clientId: { $in: clientIds } }),
    ClientMsmeDetail.find({ clientId: { $in: clientIds } }).sort({ year: -1, updatedAt: -1 }),
    ClientPlant.find({ clientId: { $in: clientIds } }),
  ])

  const addressMap = addresses.reduce((result, item) => {
    const key = item.clientId.toString()
    result[key] = result[key] || {}
    result[key][item.addressType] = item
    return result
  }, {})

  const latestMsmeMap = msmeDetails.reduce((result, item) => {
    const key = item.clientId.toString()

    if (!result[key]) {
      result[key] = item
    }

    return result
  }, {})

  const documentCountMap = documents.reduce((result, item) => {
    const key = item.clientId.toString()
    result[key] = (result[key] || 0) + 1
    return result
  }, {})

  const plantCountMap = plants.reduce((result, item) => {
    const key = item.clientId.toString()
    result[key] = (result[key] || 0) + 1
    return result
  }, {})

  const serializedClients = clients.map((client) => {
    const clientKey = client._id.toString()
    const registeredOffice = addressMap[clientKey]?.RegisteredOffice || null
    const communicationOffice = addressMap[clientKey]?.CommunicationOffice || null
    const latestMsme = latestMsmeMap[clientKey] || null
    const documentCount = documentCountMap[clientKey] || 0
    const plantCount = plantCountMap[clientKey] || 0
    const isCompleted = Boolean(
      registeredOffice && communicationOffice && latestMsme && documentCount > 0 && plantCount > 0,
    )

    return {
      id: client._id,
      clientCode: client.clientCode,
      clientLegalName: client.clientLegalName,
      tradeName: client.tradeName,
      companyType: client.companyType,
      piboCategory: client.piboCategory,
      financialYear: client.financialYear,
      state: registeredOffice?.state || '',
      city: registeredOffice?.city || '',
      documentCount,
      plantCount,
      latestMsmeYear: latestMsme?.year || '',
      status: isCompleted ? 'Completed' : 'In Progress',
      auditStatus: isCompleted ? 'Ready To Start' : 'Pending Setup',
      canStartAudit: isCompleted,
      createdAt: client.createdAt,
      updatedAt: client.updatedAt,
      createdBy: client.createdBy,
    }
  })

  res.status(200).json({
    message: 'PIBO clients retrieved successfully',
    clients: serializedClients,
  })
})

const updateCompanyBasicInfo = asyncHandler(async (req, res) => {
  assertValidCompanyBasicInfoPayload(req.body)
  const payload = sanitizeBasicInfoPayload(req.body)

  const client = await ClientBasicInfo.findByIdAndUpdate(
    req.params.clientId,
    payload,
    {
      new: true,
      runValidators: true,
    },
  )

  if (!client) {
    throw new ApiError(404, 'Client record not found')
  }

  await createAuditLog({
    user: req.user._id,
    email: req.user.email,
    action: 'COMPANY_BASIC_INFO_UPDATED',
    status: 'SUCCESS',
    ...buildRequestMetadata(req),
    metadata: {
      clientId: client._id.toString(),
      clientCode: client.clientCode,
    },
  })

  res.status(200).json({
    message: 'Company basic info updated successfully',
    client,
  })
})

const addCompanyAddress = asyncHandler(async (req, res) => {
  const { clientId, registeredOffice, communicationOffice, sameAsRegisteredAddress = false } = req.body

  if (!clientId) {
    throw new ApiError(400, 'clientId is required')
  }

  const client = await ClientBasicInfo.findById(clientId)

  if (!client) {
    throw new ApiError(404, 'Client record not found')
  }

  assertValidAddressPayload(registeredOffice, 'Registered office')
  const resolvedCommunicationAddress = sameAsRegisteredAddress ? registeredOffice : communicationOffice
  assertValidAddressPayload(resolvedCommunicationAddress, 'Communication office')

  const upsertAddress = async (addressType, address) =>
    ClientAddress.findOneAndUpdate(
      { clientId, addressType },
      {
        clientId,
        addressType,
        addressLine1: address.addressLine1?.trim(),
        addressLine2: address.addressLine2?.trim() || '',
        addressLine3: address.addressLine3?.trim() || '',
        state: address.state?.trim(),
        city: address.city?.trim(),
        pincode: address.pincode?.trim(),
      },
      {
        returnDocument: 'after',
        upsert: true,
        runValidators: true,
      },
    )

  const [registered, communication] = await Promise.all([
    upsertAddress('RegisteredOffice', registeredOffice),
    upsertAddress('CommunicationOffice', resolvedCommunicationAddress),
  ])

  await createAuditLog({
    user: req.user._id,
    email: req.user.email,
    action: 'COMPANY_ADDRESS_ADDED',
    status: 'SUCCESS',
    ...buildRequestMetadata(req),
    metadata: {
      clientId: client._id.toString(),
      clientCode: client.clientCode,
      sameAsRegisteredAddress,
    },
  })

  res.status(201).json({
    message: 'Company addresses saved successfully',
    addresses: [registered, communication],
  })
})

const uploadCompanyDocument = asyncHandler(async (req, res) => {
  const { clientId, documentType, certificateNumber, certificateDate } = req.body

  if (!req.file) {
    throw new ApiError(400, 'A document file is required')
  }

  if (!clientId) {
    throw new ApiError(400, 'clientId is required')
  }

  assertValidDocumentPayload({ documentType, certificateNumber })

  const client = await ClientBasicInfo.findById(clientId)

  if (!client) {
    throw new ApiError(404, 'Client record not found')
  }

  const uploadResult = await uploadBufferToCloudinary(req.file.buffer, {
    public_id: `${client.clientCode}-${documentType.replace(/\s+/g, '-').toLowerCase()}`,
    overwrite: true,
  })

  const document = await ClientDocument.findOneAndUpdate(
    { clientId, documentType },
    {
      clientId,
      documentType,
      certificateNumber: certificateNumber?.trim() || '',
      certificateDate: certificateDate || null,
      documentUrl: uploadResult.secure_url,
      uploadedBy: req.user._id,
      storageProvider: 'Cloudinary',
      publicId: uploadResult.public_id,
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
    action: 'COMPANY_DOCUMENT_UPLOADED',
    status: 'SUCCESS',
    ...buildRequestMetadata(req),
    metadata: {
      clientId: client._id.toString(),
      clientCode: client.clientCode,
      documentType,
    },
  })

  res.status(201).json({
    message: 'Document uploaded successfully',
    document,
  })
})

const addCompanyMsmeDetails = asyncHandler(async (req, res) => {
  const { clientId, year, msmeStatus, majorActivity, udyamNumber, turnover } = req.body

  if (!clientId) {
    throw new ApiError(400, 'clientId is required')
  }

  assertValidMsmePayload({ year, msmeStatus, majorActivity, udyamNumber })

  const client = await ClientBasicInfo.findById(clientId)

  if (!client) {
    throw new ApiError(404, 'Client record not found')
  }

  const msmeDetail = await ClientMsmeDetail.findOneAndUpdate(
    { clientId, year: year.trim() },
    {
      clientId,
      year: year.trim(),
      msmeStatus: msmeStatus.trim(),
      majorActivity: majorActivity.trim(),
      udyamNumber: udyamNumber.trim(),
      turnover: turnover ? Number(turnover) : null,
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
    action: 'COMPANY_MSME_ADDED',
    status: 'SUCCESS',
    ...buildRequestMetadata(req),
    metadata: {
      clientId: client._id.toString(),
      clientCode: client.clientCode,
      year: msmeDetail.year,
    },
  })

  res.status(201).json({
    message: 'MSME details saved successfully',
    msmeDetail,
  })
})

module.exports = {
  addCompanyAddress,
  addCompanyMsmeDetails,
  createCompanyBasicInfo,
  getCompanyBasicInfo,
  listCompanyBasicInfo,
  updateCompanyBasicInfo,
  uploadCompanyDocument,
}
