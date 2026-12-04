const ApiError = require('./ApiError')
const { validateEmail, validateMobile, validatePincode } = require('./validation')

const assertValidClientId = (clientId) => {
  if (!String(clientId || '').trim()) {
    throw new ApiError(400, 'clientId is required')
  }
}

const assertValidPlantPayload = (plant) => {
  const requiredFields = ['plantName', 'plantAddress', 'state', 'city', 'pincode']
  const missingField = requiredFields.find((field) => !String(plant?.[field] || '').trim())

  if (missingField) {
    throw new ApiError(400, `${missingField} is required for each plant`) 
  }

  if (!validatePincode(plant.pincode)) {
    throw new ApiError(400, 'Plant pincode must be a valid 6 digit number')
  }
}

const assertValidAuthorizationPayload = (entry) => {
  const requiredFields = ['clientId', 'plantId', 'authorizationType']
  const missingField = requiredFields.find((field) => !String(entry?.[field] || '').trim())

  if (missingField) {
    throw new ApiError(400, `${missingField} is required for authorization entry`) 
  }

  if (entry.factoryHeadEmail && !validateEmail(entry.factoryHeadEmail)) {
    throw new ApiError(400, 'Factory head email must be valid')
  }

  if (entry.factoryHeadContact && !validateMobile(entry.factoryHeadContact)) {
    throw new ApiError(400, 'Factory head contact must be a valid 10 digit mobile number')
  }
}

const assertValidRows = (items, rowValidator, message) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, message)
  }

  items.forEach((item) => rowValidator(item))
}

module.exports = {
  assertValidAuthorizationPayload,
  assertValidClientId,
  assertValidPlantPayload,
  assertValidRows,
}
