const mongoose = require('mongoose');

const trainingRegistrationSchema = new mongoose.Schema(
  {
    training: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Training',
      required: [true, 'Training reference is required'],
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: [true, 'Employee reference is required'],
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
    participationStatus: {
      type: String,
      enum: {
        values: ['Registered', 'Attending', 'Completed', 'Cancelled'],
        message: 'Invalid participation status',
      },
      default: 'Registered',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

trainingRegistrationSchema.index({ training: 1, employee: 1 }, { unique: true });

module.exports = mongoose.model('TrainingRegistration', trainingRegistrationSchema);
