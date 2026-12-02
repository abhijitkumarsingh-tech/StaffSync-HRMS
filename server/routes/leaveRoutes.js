const express = require('express');
const {
  applyLeave,
  getLeaves,
  reviewLeave,
  cancelLeave,
} = require('../controllers/leaveController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getLeaves);
router.post('/', applyLeave);
router.patch('/:id/review', authorize('hr', 'manager'), reviewLeave);
router.delete('/:id', cancelLeave);

module.exports = router;
