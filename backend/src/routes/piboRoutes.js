const express = require('express')
const {
  addCompanyAddress,
  addCompanyMsmeDetails,
  createCompanyBasicInfo,
  getCompanyBasicInfo,
  listCompanyBasicInfo,
  updateCompanyBasicInfo,
  uploadCompanyDocument,
} = require('../controllers/piboCompanyController')
const { ROLES } = require('../constants/roles')
const { protect } = require('../middleware/authMiddleware')
const { authorize } = require('../middleware/roleMiddleware')
const { uploadSingleDocument } = require('../middleware/uploadMiddleware')

const router = express.Router()

router.use(protect)

router.post('/company-basic-info/create', authorize(ROLES.ADMIN, ROLES.MANAGER), createCompanyBasicInfo)
router.get('/company-basic-info', authorize(ROLES.ADMIN, ROLES.MANAGER, ROLES.AUDITOR), listCompanyBasicInfo)
router.get('/company-basic-info/:clientId', authorize(ROLES.ADMIN, ROLES.MANAGER, ROLES.AUDITOR), getCompanyBasicInfo)
router.put('/company-basic-info/update/:clientId', authorize(ROLES.ADMIN, ROLES.MANAGER), updateCompanyBasicInfo)
router.post('/company-address/add', authorize(ROLES.ADMIN, ROLES.MANAGER), addCompanyAddress)
router.post('/company-documents/upload', authorize(ROLES.ADMIN, ROLES.MANAGER), uploadSingleDocument, uploadCompanyDocument)
router.post('/company-msme/add', authorize(ROLES.ADMIN, ROLES.MANAGER), addCompanyMsmeDetails)

module.exports = router
