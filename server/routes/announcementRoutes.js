const express = require('express');
const {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} = require('../controllers/announcementController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getAnnouncements);
router.post('/', authorize('hr'), createAnnouncement);
router.put('/:id', authorize('hr'), updateAnnouncement);
router.delete('/:id', authorize('hr'), deleteAnnouncement);

module.exports = router;
