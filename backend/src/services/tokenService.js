const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const RefreshToken = require('../models/RefreshToken')
const { env } = require('../config/env')

const durationUnits = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
}

const parseDurationToMs = (duration) => {
  const match = String(duration).match(/^(\d+)([smhd])$/i)

  if (!match) {
    throw new Error(`Unsupported token duration format: ${duration}`)
  }

  const [, value, unit] = match
  return Number(value) * durationUnits[unit.toLowerCase()]
}

const buildPayload = (user) => ({
  sub: user._id.toString(),
  email: user.email,
  role: user.role,
  name: user.name,
})

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex')

const generateAccessToken = (user) =>
  jwt.sign(buildPayload(user), env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn,
  })

const generateRefreshToken = (user) => {
  const jwtId = crypto.randomUUID()
  const token = jwt.sign(
    {
      ...buildPayload(user),
      type: 'refresh',
      jti: jwtId,
    },
    env.jwtRefreshSecret,
    {
      expiresIn: env.jwtRefreshExpiresIn,
    },
  )

  return { token, jwtId }
}

const setRefreshTokenCookie = (res, refreshToken, expiresAt) => {
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    expires: expiresAt,
  })
}

const clearRefreshTokenCookie = (res) => {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
  })
}

const issueTokens = async ({ user, ipAddress, userAgent, previousToken = null }) => {
  const accessToken = generateAccessToken(user)
  const { token: refreshToken, jwtId } = generateRefreshToken(user)
  const now = Date.now()
  const accessTokenExpiresAt = new Date(now + parseDurationToMs(env.jwtAccessExpiresIn))
  const refreshTokenExpiresAt = new Date(now + parseDurationToMs(env.jwtRefreshExpiresIn))

  if (previousToken) {
    previousToken.revokedAt = new Date()
    await previousToken.save()
  }

  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(refreshToken),
    jwtId,
    expiresAt: refreshTokenExpiresAt,
    createdByIp: ipAddress,
    userAgent,
  })

  await RefreshToken.deleteMany({
    user: user._id,
    expiresAt: { $lt: new Date() },
  })

  return {
    accessToken,
    refreshToken,
    accessTokenExpiresAt,
    refreshTokenExpiresAt,
  }
}

const verifyAccessToken = (token) => jwt.verify(token, env.jwtAccessSecret)
const verifyRefreshToken = (token) => jwt.verify(token, env.jwtRefreshSecret)

module.exports = {
  clearRefreshTokenCookie,
  hashToken,
  issueTokens,
  parseDurationToMs,
  setRefreshTokenCookie,
  verifyAccessToken,
  verifyRefreshToken,
}
