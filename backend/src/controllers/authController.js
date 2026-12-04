const ApiError = require('../utils/ApiError')
const asyncHandler = require('../utils/asyncHandler')
const User = require('../models/User')
const RefreshToken = require('../models/RefreshToken')
const {
  clearRefreshTokenCookie,
  hashToken,
  issueTokens,
  setRefreshTokenCookie,
  verifyRefreshToken,
} = require('../services/tokenService')
const { createAuditLog } = require('../services/auditService')
const { serializeUser } = require('../utils/authHelpers')

const getRequestMetadata = (req) => ({
  ipAddress: req.ip,
  userAgent: req.get('user-agent') || 'Unknown user agent',
})

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required')
  }

  const normalizedEmail = email.trim().toLowerCase()
  const user = await User.findOne({ email: normalizedEmail }).select('+password')
  const requestMetadata = getRequestMetadata(req)

  if (!user || !(await user.comparePassword(password))) {
    await createAuditLog({
      email: normalizedEmail,
      action: 'LOGIN_FAILURE',
      status: 'FAILURE',
      ...requestMetadata,
      metadata: {
        reason: 'Invalid credentials',
      },
    })

    throw new ApiError(401, 'Invalid email or password')
  }

  if (!user.isActive) {
    await createAuditLog({
      user: user._id,
      email: user.email,
      action: 'LOGIN_FAILURE',
      status: 'FAILURE',
      ...requestMetadata,
      metadata: {
        reason: 'Inactive account',
      },
    })

    throw new ApiError(403, 'Your account is inactive. Contact an administrator.')
  }

  user.lastLoginAt = new Date()
  await user.save()

  const issuedTokens = await issueTokens({
    user,
    ...requestMetadata,
  })

  await createAuditLog({
    user: user._id,
    email: user.email,
    action: 'LOGIN_SUCCESS',
    status: 'SUCCESS',
    ...requestMetadata,
    metadata: {
      role: user.role,
      lastLoginAt: user.lastLoginAt,
    },
  })

  setRefreshTokenCookie(res, issuedTokens.refreshToken, issuedTokens.refreshTokenExpiresAt)

  res.status(200).json({
    message: 'Login successful',
    ...serializeUser(user),
    accessToken: issuedTokens.accessToken,
    accessTokenExpiresAt: issuedTokens.accessTokenExpiresAt,
  })
})

const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies.refreshToken || req.body.refreshToken

  if (!refreshToken) {
    throw new ApiError(401, 'Refresh token is required')
  }

  let payload

  try {
    payload = verifyRefreshToken(refreshToken)
  } catch (error) {
    throw new ApiError(401, 'Invalid or expired refresh token')
  }

  if (payload.type !== 'refresh' || !payload.jti) {
    throw new ApiError(401, 'Invalid refresh token payload')
  }

  const storedToken = await RefreshToken.findOne({
    tokenHash: hashToken(refreshToken),
  })

  if (!storedToken || storedToken.revokedAt || storedToken.expiresAt <= new Date()) {
    throw new ApiError(401, 'Refresh token is no longer valid')
  }

  if (storedToken.jwtId !== payload.jti) {
    throw new ApiError(401, 'Refresh token validation failed')
  }

  const user = await User.findById(payload.sub)

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Access denied for this account')
  }

  const requestMetadata = getRequestMetadata(req)
  const issuedTokens = await issueTokens({
    user,
    ...requestMetadata,
    previousToken: storedToken,
  })

  await createAuditLog({
    user: user._id,
    email: user.email,
    action: 'TOKEN_REFRESH',
    status: 'SUCCESS',
    ...requestMetadata,
    metadata: {
      role: user.role,
    },
  })

  setRefreshTokenCookie(res, issuedTokens.refreshToken, issuedTokens.refreshTokenExpiresAt)

  res.status(200).json({
    message: 'Session refreshed',
    ...serializeUser(user),
    accessToken: issuedTokens.accessToken,
    accessTokenExpiresAt: issuedTokens.accessTokenExpiresAt,
  })
})

const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies.refreshToken || req.body.refreshToken
  const requestMetadata = getRequestMetadata(req)
  let storedToken = null

  if (refreshToken) {
    storedToken = await RefreshToken.findOne({
      tokenHash: hashToken(refreshToken),
    })

    if (storedToken && !storedToken.revokedAt) {
      storedToken.revokedAt = new Date()
      await storedToken.save()
    }
  }

  clearRefreshTokenCookie(res)

  if (storedToken) {
    const user = await User.findById(storedToken.user)
    await createAuditLog({
      user: user?._id || null,
      email: user?.email || null,
      action: 'LOGOUT',
      status: 'SUCCESS',
      ...requestMetadata,
      metadata: {
        revokedTokenId: storedToken._id.toString(),
      },
    })
  }

  res.status(200).json({
    message: 'Logged out successfully',
  })
})

const getCurrentUser = asyncHandler(async (req, res) => {
  res.status(200).json({
    message: 'Authenticated user retrieved successfully',
    ...serializeUser(req.user),
  })
})

module.exports = {
  getCurrentUser,
  login,
  logout,
  refresh,
}
