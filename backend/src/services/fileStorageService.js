const cloudinary = require('cloudinary').v2
const { env } = require('../config/env')
const ApiError = require('../utils/ApiError')

const isCloudinaryConfigured = () =>
  Boolean(env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret)

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
  })
}

const uploadBufferToCloudinary = (fileBuffer, options = {}) => {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(500, 'Cloudinary is not configured on the server')
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'epr-kavach/pibo-documents',
        resource_type: 'auto',
        ...options,
      },
      (error, result) => {
        if (error) {
          return reject(error)
        }

        return resolve(result)
      },
    )

    uploadStream.end(fileBuffer)
  })
}

module.exports = {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
}
