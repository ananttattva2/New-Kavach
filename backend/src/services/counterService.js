const Counter = require('../models/Counter')

const getNextClientCode = async () => {
  const counter = await Counter.findOneAndUpdate(
    { key: 'PL-PIBO' },
    { $inc: { sequenceValue: 1 } },
    {
      returnDocument: 'after',
      upsert: true,
      setDefaultsOnInsert: true,
    },
  )

  const serial = String(counter.sequenceValue).padStart(4, '0')
  return `PL-PIBO-${serial}`
}

module.exports = { getNextClientCode }
