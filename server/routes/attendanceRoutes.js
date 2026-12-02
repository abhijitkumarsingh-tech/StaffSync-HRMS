const express = require('express');
const {
  checkIn,
  checkOut,
  getTodayAttendance,
  getAttendanceRecords,
  markManualAttendance,
  getAttendanceReport,
} = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/check-in', checkIn);
router.post('/check-out', checkOut);
router.get('/today', getTodayAttendance);
router.get('/report', authorize('hr', 'manager'), getAttendanceReport);
router.post('/manual', authorize('hr'), markManualAttendance);
router.get('/', getAttendanceRecords);

module.exports = router;
