const express = require('express');
const {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} = require('../controllers/departmentController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getDepartments);
router.post('/', authorize('hr'), createDepartment);
router.put('/:id', authorize('hr'), updateDepartment);
router.delete('/:id', authorize('hr'), deleteDepartment);

module.exports = router;
