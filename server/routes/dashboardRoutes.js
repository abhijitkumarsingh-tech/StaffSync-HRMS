const express = require('express');
const {
  getDashboardStats,
  getHRDashboard,
  getManagerDashboard,
  getEmployeeDashboard,
} = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getDashboardStats);
router.get('/hr', authorize('hr'), getHRDashboard);
router.get('/manager', authorize('manager'), getManagerDashboard);
router.get('/employee', authorize('employee'), getEmployeeDashboard);

module.exports = router;
