const mongoose = require('mongoose')

const counterSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    sequenceValue: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: false,
    versionKey: false,
    collection: 'counters',
  },
)

module.exports = mongoose.model('Counter', counterSchema)
