const express = require('express');
const {
  getEmployees,
  getManagersList,
  getEmployeeById,
  createEmployee,
  createManager,
  updateEmployee,
  updateMyProfile,
  deleteEmployee,
} = require('../controllers/employeeController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/managers', authorize('hr'), getManagersList);
router.post('/managers', authorize('hr'), createManager);
router.put('/me/profile', updateMyProfile);

router.get('/', authorize('hr', 'manager'), getEmployees);
router.post('/', authorize('hr'), createEmployee);
router.get('/:id', getEmployeeById);
router.put('/:id', authorize('hr'), updateEmployee);
router.delete('/:id', authorize('hr'), deleteEmployee);

module.exports = router;
