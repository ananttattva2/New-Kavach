const multer = require('multer')
const ApiError = require('../utils/ApiError')

const allowedMimeTypes = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return callback(new ApiError(400, 'Unsupported file type. Upload PDF, PNG, JPG, or DOCX only.'))
    }

    return callback(null, true)
  },
})

module.exports = {
  uploadSingleDocument: upload.single('document'),
}
