const Training = require('../models/Training');
const TrainingRegistration = require('../models/TrainingRegistration');
const Employee = require('../models/Employee');
const { escapeRegex } = require('../utils/regexHelper');

/**
 * List all training programs with participant counts and current employee's registration status.
 * GET /api/trainings
 */
const getTrainings = async (req, res, next) => {
  try {
    const { status = '', category = '', search = '' } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (category) filter.category = category;
    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { category: regex }, { instructor: regex }];
    }

    const trainings = await Training.find(filter)
      .populate({
        path: 'createdBy',
        select: 'email role employee',
        populate: { path: 'employee', select: 'firstName lastName designation' },
      })
      .sort({ trainingDate: 1, createdAt: -1 })
      .lean();

    const trainingIds = trainings.map((t) => t._id);
    const registrations = await TrainingRegistration.find({
      training: { $in: trainingIds },
      participationStatus: { $ne: 'Cancelled' },
    }).lean();

    const countByTraining = new Map();
    const myRegByTraining = new Map();

    for (const reg of registrations) {
      const key = String(reg.training);
      countByTraining.set(key, (countByTraining.get(key) || 0) + 1);
      if (req.employee && String(reg.employee) === String(req.employee._id)) {
        myRegByTraining.set(key, reg);
      }
    }

    const enriched = trainings.map((training) => {
      const key = String(training._id);
      const myReg = myRegByTraining.get(key) || null;
      return {
        ...training,
        registeredCount: countByTraining.get(key) || 0,
        isRegistered: Boolean(myReg),
        myRegistration: myReg,
      };
    });

    res.json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new training program (Manager or HR).
 * POST /api/trainings
 */
const createTraining = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      trainingDate,
      duration,
      instructor,
      location,
      maxParticipants,
      status = 'Upcoming',
    } = req.body;

    if (!title || !description || !category || !trainingDate || !duration) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, category, training date, and duration are required.',
      });
    }

    const parsedCapacity =
      maxParticipants !== undefined && maxParticipants !== '' ? Number(maxParticipants) : 30;
    if (!Number.isFinite(parsedCapacity) || parsedCapacity < 1) {
      return res.status(400).json({
        success: false,
        message: 'Maximum participants must be at least 1.',
      });
    }

    const training = await Training.create({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      trainingDate,
      duration: duration.trim(),
      instructor: (instructor || 'Internal L&D Team').trim(),
      location: (location || 'Virtual / Training Room A').trim(),
      maxParticipants: parsedCapacity,
      status,
      createdBy: req.user._id,
    });

    const populated = await Training.findById(training._id).populate({
      path: 'createdBy',
      select: 'email role employee',
      populate: { path: 'employee', select: 'firstName lastName designation' },
    });

    res.status(201).json({
      success: true,
      message: 'Training program created successfully.',
      data: {
        ...populated.toObject(),
        registeredCount: 0,
        isRegistered: false,
        myRegistration: null,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update a training program (Creator Manager or HR).
 * PUT /api/trainings/:id
 */
const updateTraining = async (req, res, next) => {
  try {
    const training = await Training.findById(req.params.id);
    if (!training) {
      return res.status(404).json({
        success: false,
        message: 'Training program not found.',
      });
    }

    if (req.user.role === 'manager' && String(training.createdBy) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Managers can only edit training programs they created.',
      });
    }

    const fields = [
      'title',
      'description',
      'category',
      'trainingDate',
      'duration',
      'instructor',
      'location',
      'maxParticipants',
      'status',
    ];

    for (const field of fields) {
      if (req.body[field] !== undefined) {
        training[field] =
          typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
      }
    }

    await training.save();

    res.json({
      success: true,
      message: 'Training program updated successfully.',
      data: training,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a training program and its registrations (Creator Manager or HR).
 * DELETE /api/trainings/:id
 */
const deleteTraining = async (req, res, next) => {
  try {
    const training = await Training.findById(req.params.id);
    if (!training) {
      return res.status(404).json({
        success: false,
        message: 'Training program not found.',
      });
    }

    if (req.user.role === 'manager' && String(training.createdBy) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Managers can only delete training programs they created.',
      });
    }

    await TrainingRegistration.deleteMany({ training: training._id });
    await training.deleteOne();

    res.json({
      success: true,
      message: 'Training program deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Register the authenticated employee for a training program.
 * POST /api/trainings/:id/register
 */
const registerForTraining = async (req, res, next) => {
  try {
    if (!req.employee) {
      return res.status(400).json({
        success: false,
        message: 'Employee profile is required to register for training.',
      });
    }

    const training = await Training.findById(req.params.id);
    if (!training) {
      return res.status(404).json({
        success: false,
        message: 'Training program not found.',
      });
    }

    if (training.status === 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Registration is closed for completed training programs.',
      });
    }

    const activeCount = await TrainingRegistration.countDocuments({
      training: training._id,
      participationStatus: { $ne: 'Cancelled' },
    });

    if (activeCount >= training.maxParticipants) {
      return res.status(400).json({
        success: false,
        message: 'This training program has reached its maximum participant capacity.',
      });
    }

    const existing = await TrainingRegistration.findOne({
      training: training._id,
      employee: req.employee._id,
    });

    if (existing) {
      if (existing.participationStatus === 'Cancelled') {
        existing.participationStatus = 'Registered';
        existing.registeredAt = new Date();
        await existing.save();
        return res.json({
          success: true,
          message: 'Re-registered for training program successfully.',
          data: existing,
        });
      }
      return res.status(409).json({
        success: false,
        message: 'You are already registered for this training program.',
      });
    }

    const registration = await TrainingRegistration.create({
      training: training._id,
      employee: req.employee._id,
      participationStatus: 'Registered',
    });

    res.status(201).json({
      success: true,
      message: `Successfully registered for "${training.title}".`,
      data: registration,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Cancel own training registration.
 * DELETE /api/trainings/:id/register
 */
const cancelTrainingRegistration = async (req, res, next) => {
  try {
    if (!req.employee) {
      return res.status(400).json({
        success: false,
        message: 'Employee profile not found.',
      });
    }

    const registration = await TrainingRegistration.findOne({
      training: req.params.id,
      employee: req.employee._id,
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration record not found.',
      });
    }

    if (registration.participationStatus === 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel a completed training registration.',
      });
    }

    registration.participationStatus = 'Cancelled';
    await registration.save();

    res.json({
      success: true,
      message: 'Training registration cancelled.',
      data: registration,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get participants for a training program (Manager or HR).
 * GET /api/trainings/:id/participants
 */
const getTrainingParticipants = async (req, res, next) => {
  try {
    const training = await Training.findById(req.params.id);
    if (!training) {
      return res.status(404).json({
        success: false,
        message: 'Training program not found.',
      });
    }

    const filter = { training: training._id };
    if (req.user.role === 'manager' && String(training.createdBy) !== String(req.user._id)) {
      const teamMembers = await Employee.find({ manager: req.employee?._id }).select('_id');
      filter.employee = { $in: teamMembers.map((m) => m._id) };
    }

    const participants = await TrainingRegistration.find(filter)
      .populate({
        path: 'employee',
        select: 'firstName lastName employeeId email designation department',
        populate: { path: 'department', select: 'name code' },
      })
      .sort({ registeredAt: -1 });

    res.json({
      success: true,
      data: participants,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update a participant's training status (Manager or HR).
 * PATCH /api/trainings/registrations/:registrationId
 */
const updateParticipationStatus = async (req, res, next) => {
  try {
    const { participationStatus, notes } = req.body;

    if (!['Registered', 'Attending', 'Completed', 'Cancelled'].includes(participationStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid participation status.',
      });
    }

    const registration = await TrainingRegistration.findById(req.params.registrationId).populate(
      'training'
    );

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Training registration not found.',
      });
    }

    if (
      req.user.role === 'manager' &&
      String(registration.training?.createdBy) !== String(req.user._id)
    ) {
      const emp = await Employee.findById(registration.employee).select('manager');
      if (!emp || String(emp.manager) !== String(req.employee?._id)) {
        return res.status(403).json({
          success: false,
          message: 'You can only update participation for your trainings or team members.',
        });
      }
    }

    registration.participationStatus = participationStatus;
    if (notes !== undefined) registration.notes = notes.trim();
    await registration.save();

    const populated = await TrainingRegistration.findById(registration._id).populate({
      path: 'employee',
      select: 'firstName lastName employeeId email designation department',
      populate: { path: 'department', select: 'name code' },
    });

    res.json({
      success: true,
      message: 'Participation status updated.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current employee's training registrations.
 * GET /api/trainings/my-registrations
 */
const getMyTrainingRegistrations = async (req, res, next) => {
  try {
    if (!req.employee) {
      return res.json({ success: true, data: [] });
    }

    const registrations = await TrainingRegistration.find({ employee: req.employee._id })
      .populate('training')
      .sort({ registeredAt: -1 });

    res.json({
      success: true,
      data: registrations,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTrainings,
  createTraining,
  updateTraining,
  deleteTraining,
  registerForTraining,
  cancelTrainingRegistration,
  getTrainingParticipants,
  updateParticipationStatus,
  getMyTrainingRegistrations,
};
