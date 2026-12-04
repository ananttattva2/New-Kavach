const ApiError = require('./ApiError')
const {
  validateEmail,
  validateGst,
  validateMobile,
  validatePan,
  validatePincode,
} = require('./validation')

const assertValidCompanyBasicInfoPayload = (payload) => {
  const requiredFields = [
    'clientLegalName',
    'tradeName',
    'companyType',
    'financialYear',
    'piboCategory',
    'authorizedPersonName',
    'authorizedPersonContactNumber',
    'authorizedPersonEmail',
    'coordinatingPersonName',
    'coordinatingPersonContactNumber',
    'coordinatingPersonEmail',
  ]

  const missingField = requiredFields.find((field) => !String(payload[field] || '').trim())

  if (missingField) {
    throw new ApiError(400, `${missingField} is required`)
  }

  if (!validateEmail(payload.authorizedPersonEmail) || !validateEmail(payload.coordinatingPersonEmail)) {
    throw new ApiError(400, 'Please enter valid authorized and coordinating person email addresses')
  }

  if (
    !validateMobile(payload.authorizedPersonContactNumber) ||
    !validateMobile(payload.coordinatingPersonContactNumber)
  ) {
    throw new ApiError(400, 'Please enter valid 10 digit mobile numbers for both contacts')
  }
}

const assertValidAddressPayload = (address, label) => {
  const requiredFields = ['addressLine1', 'state', 'city', 'pincode']
  const missingField = requiredFields.find((field) => !String(address?.[field] || '').trim())

  if (missingField) {
    throw new ApiError(400, `${label} ${missingField} is required`)
  }

  if (!validatePincode(address.pincode)) {
    throw new ApiError(400, `${label} pincode must be a valid 6 digit number`)
  }
}

const assertValidDocumentPayload = ({ documentType, certificateNumber }) => {
  if (!documentType) {
    throw new ApiError(400, 'documentType is required')
  }

  if (documentType === 'GST Certificate' && certificateNumber && !validateGst(certificateNumber)) {
    throw new ApiError(400, 'GST Certificate number must be a valid GSTIN')
  }

  if (documentType === 'PAN Card' && certificateNumber && !validatePan(certificateNumber)) {
    throw new ApiError(400, 'PAN Card number must be a valid PAN')
  }
}

const assertValidMsmePayload = (payload) => {
  const requiredFields = ['year', 'msmeStatus', 'majorActivity', 'udyamNumber']
  const missingField = requiredFields.find((field) => !String(payload[field] || '').trim())

  if (missingField) {
    throw new ApiError(400, `${missingField} is required`)
  }
}

module.exports = {
  assertValidAddressPayload,
  assertValidCompanyBasicInfoPayload,
  assertValidDocumentPayload,
  assertValidMsmePayload,
}
