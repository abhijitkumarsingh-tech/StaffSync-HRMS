const mongoose = require('mongoose');

const trainingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Training title is required'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      required: [true, 'Training description is required'],
      trim: true,
      maxlength: [2500, 'Description cannot exceed 2500 characters'],
    },
    category: {
      type: String,
      required: [true, 'Training category is required'],
      trim: true,
      maxlength: [80, 'Category cannot exceed 80 characters'],
    },
    trainingDate: {
      type: Date,
      required: [true, 'Training date is required'],
    },
    duration: {
      type: String,
      required: [true, 'Training duration is required'],
      trim: true,
      maxlength: [60, 'Duration cannot exceed 60 characters'],
    },
    instructor: {
      type: String,
      trim: true,
      maxlength: [100, 'Instructor name cannot exceed 100 characters'],
      default: 'Internal L&D Team',
    },
    location: {
      type: String,
      trim: true,
      maxlength: [150, 'Location cannot exceed 150 characters'],
      default: 'Virtual / Training Room A',
    },
    maxParticipants: {
      type: Number,
      default: 30,
      min: [1, 'Maximum participants must be at least 1'],
    },
    status: {
      type: String,
      enum: {
        values: ['Upcoming', 'Ongoing', 'Completed'],
        message: 'Training status must be Upcoming, Ongoing, or Completed',
      },
      default: 'Upcoming',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

trainingSchema.index({ status: 1, trainingDate: 1 });

module.exports = mongoose.model('Training', trainingSchema);
