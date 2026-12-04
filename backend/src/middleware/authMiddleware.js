const ApiError = require('../utils/ApiError')
const User = require('../models/User')
const { verifyAccessToken } = require('../services/tokenService')

const protect = async (req, res, next) => {
  try {
    const authorizationHeader = req.headers.authorization || ''
    const token = authorizationHeader.startsWith('Bearer ')
      ? authorizationHeader.split(' ')[1]
      : null

    if (!token) {
      return next(new ApiError(401, 'Authentication required'))
    }

    const payload = verifyAccessToken(token)
    const user = await User.findById(payload.sub)

    if (!user || !user.isActive) {
      return next(new ApiError(401, 'Access denied for this account'))
    }

    req.user = user
    next()
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Access token expired'))
    }

    return next(new ApiError(401, 'Invalid access token'))
  }
}

module.exports = { protect }
