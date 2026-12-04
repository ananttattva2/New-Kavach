const asyncHandler = require('../utils/asyncHandler')
const ApiError = require('../utils/ApiError')
const User = require('../models/User')
const { dashboardModules } = require('../utils/authHelpers')
const { ALL_ROLES } = require('../constants/roles')

const getDashboard = asyncHandler(async (req, res) => {
  res.status(200).json({
    message: 'Dashboard data retrieved successfully',
    overview: {
      role: req.user.role,
      lastLoginAt: req.user.lastLoginAt,
      modules: dashboardModules[req.user.role] || [],
    },
  })
})

const getSharedWorkspace = asyncHandler(async (req, res) => {
  res.status(200).json({
    message: 'Shared compliance workspace loaded',
    items: [
      'Compliance alerts',
      'Pending filings',
      'Recent activity',
      'Client onboarding queue',
    ],
  })
})

const getAdminWorkspace = asyncHandler(async (req, res) => {
  res.status(200).json({
    message: 'Admin workspace loaded',
    responsibilities: [
      'Manage users and role assignments',
      'Approve operational workflows',
      'Configure platform level compliance rules',
    ],
  })
})

const getManagerWorkspace = asyncHandler(async (req, res) => {
  res.status(200).json({
    message: 'Manager workspace loaded',
    responsibilities: [
      'Review client submissions',
      'Track purchase and sales uploads',
      'Monitor credit utilisation',
    ],
  })
})

const getAuditorWorkspace = asyncHandler(async (req, res) => {
  res.status(200).json({
    message: 'Auditor workspace loaded',
    responsibilities: [
      'Inspect immutable audit trails',
      'Validate supporting evidence',
      'Prepare readiness findings',
    ],
  })
})

const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body

  if (!name || !email || !password || !role) {
    throw new ApiError(400, 'Name, email, password, and role are required')
  }

  if (!ALL_ROLES.includes(role)) {
    throw new ApiError(400, 'Invalid role selected')
  }

  const normalizedEmail = email.trim().toLowerCase()
  const existingUser = await User.findOne({ email: normalizedEmail })

  if (existingUser) {
    throw new ApiError(409, 'A user with this email already exists')
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role,
  })

  res.status(201).json({
    message: 'User created successfully',
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
    },
  })
})

const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body
  const { userId } = req.params

  if (!role) {
    throw new ApiError(400, 'Role is required')
  }

  if (!ALL_ROLES.includes(role)) {
    throw new ApiError(400, 'Invalid role selected')
  }

  const user = await User.findById(userId)

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  user.role = role
  await user.save()

  res.status(200).json({
    message: 'User role updated successfully',
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      updatedAt: user.updatedAt,
    },
  })
})

const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 })

  res.status(200).json({
    message: 'Users retrieved successfully',
    users: users.map((user) => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    })),
  })
})

module.exports = {
  createUser,
  getAdminWorkspace,
  getAuditorWorkspace,
  getDashboard,
  getManagerWorkspace,
  getSharedWorkspace,
  listUsers,
  updateUserRole,
}
