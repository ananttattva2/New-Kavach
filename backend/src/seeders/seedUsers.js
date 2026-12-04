require('../config/env')
const { connectDatabase } = require('../config/db')
const User = require('../models/User')
const { ROLES } = require('../constants/roles')

const seedUsers = async () => {
  await connectDatabase()

  const seedDefinitions = [
    {
      name: 'EPR Kavach Admin',
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
      role: ROLES.ADMIN,
    },
    {
      name: 'EPR Kavach Manager',
      email: process.env.MANAGER_EMAIL,
      password: process.env.MANAGER_PASSWORD,
      role: ROLES.MANAGER,
    },
    {
      name: 'EPR Kavach Auditor',
      email: process.env.AUDITOR_EMAIL,
      password: process.env.AUDITOR_PASSWORD,
      role: ROLES.AUDITOR,
    },
  ]

  for (const userDefinition of seedDefinitions) {
    const existingUser = await User.findOne({ email: userDefinition.email })

    if (existingUser) {
      existingUser.name = userDefinition.name
      existingUser.role = userDefinition.role
      existingUser.isActive = true
      existingUser.password = userDefinition.password
      await existingUser.save()
      continue
    }

    await User.create(userDefinition)
  }

  console.log('Seed users created or updated successfully.')
  process.exit(0)
}

seedUsers().catch((error) => {
  console.error('Failed to seed users', error)
  process.exit(1)
})
