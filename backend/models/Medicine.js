
import mongoose from 'mongoose'

const medicineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    genericName: {
      type: String,
      required: true,
      trim: true,
    },
    strength: {
      type: String,
      default: '',
    },
    dosageForm: {
      type: String,
      default: 'Other',
    },
    category: {
      type: String,
      default: 'Uncategorized',
    },
    description: {
      type: String,
      default: '',
    },
    manufacturer: {
      type: String,
      default: 'Unknown manufacturer',
    },

    // null means prescription status has not been verified
    requiresPrescription: {
      type: Boolean,
      default: null,
    },

    // AeroMed's own selling price
    price: {
      type: Number,
      default: null,
      min: 0,
    },

    // Retail price from the original dataset
    sourceMrp: {
      type: Number,
      default: null,
      min: 0,
    },

    stockQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Dataset identification
    source: {
      type: String,
      default: 'demo',
    },
    sourceId: {
      type: String,
      unique: true,
      sparse: true,
    },
  },
  { timestamps: true }
)

const Medicine = mongoose.model('Medicine', medicineSchema)

export default Medicine
