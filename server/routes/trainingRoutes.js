const express = require('express');
const {
  getTrainings,
  createTraining,
  updateTraining,
  deleteTraining,
  registerForTraining,
  cancelTrainingRegistration,
  getTrainingParticipants,
  updateParticipationStatus,
  getMyTrainingRegistrations,
} = require('../controllers/trainingController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getTrainings);
router.get('/my-registrations', getMyTrainingRegistrations);
router.post('/', authorize('hr', 'manager'), createTraining);
router.put('/:id', authorize('hr', 'manager'), updateTraining);
router.delete('/:id', authorize('hr', 'manager'), deleteTraining);

router.post('/:id/register', registerForTraining);
router.delete('/:id/register', cancelTrainingRegistration);
router.get('/:id/participants', authorize('hr', 'manager'), getTrainingParticipants);
router.patch(
  '/registrations/:registrationId',
  authorize('hr', 'manager'),
  updateParticipationStatus
);

module.exports = router;
