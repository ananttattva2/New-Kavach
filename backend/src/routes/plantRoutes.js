const express = require('express')
const {
  addAirEmissionEntries,
  addCapacityValidationEntries,
  addCtoAdditionalDetails,
  addHazardousWasteEntries,
  addPlantAuthorizations,
  addProductionCapacityEntries,
  addWaterConsumptionEntries,
  createPlants,
  getPlantModuleData,
} = require('../controllers/plantAuthorizationController')
const { ROLES } = require('../constants/roles')
const { protect } = require('../middleware/authMiddleware')
const { authorize } = require('../middleware/roleMiddleware')
const { uploadSingleDocument } = require('../middleware/uploadMiddleware')

const router = express.Router()

router.use(protect)

router.post('/create', authorize(ROLES.ADMIN, ROLES.MANAGER), createPlants)
router.get('/:clientId', authorize(ROLES.ADMIN, ROLES.MANAGER, ROLES.AUDITOR), getPlantModuleData)
router.post('/authorization/add', authorize(ROLES.ADMIN, ROLES.MANAGER), uploadSingleDocument, addPlantAuthorizations)
router.post('/production-capacity/add', authorize(ROLES.ADMIN, ROLES.MANAGER), addProductionCapacityEntries)
router.post('/capacity-validation/add', authorize(ROLES.ADMIN, ROLES.MANAGER), addCapacityValidationEntries)
router.post('/cto-additional-details/add', authorize(ROLES.ADMIN, ROLES.MANAGER), addCtoAdditionalDetails)
router.post('/water-consumption/add', authorize(ROLES.ADMIN, ROLES.MANAGER), addWaterConsumptionEntries)
router.post('/air-emission/add', authorize(ROLES.ADMIN, ROLES.MANAGER), addAirEmissionEntries)
router.post('/hazardous-waste/add', authorize(ROLES.ADMIN, ROLES.MANAGER), addHazardousWasteEntries)

module.exports = router
