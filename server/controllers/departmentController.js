const Department = require('../models/Department');
const Employee = require('../models/Employee');

/**
 * List all departments with head details and active employee counts.
 * GET /api/departments
 */
const getDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find()
      .populate('head', 'firstName lastName employeeId email designation')
      .sort({ name: 1 })
      .lean();

    const counts = await Employee.aggregate([
      { $match: { department: { $ne: null } } },
      {
        $group: {
          _id: '$department',
          totalEmployees: { $sum: 1 },
          activeEmployees: {
            $sum: { $cond: [{ $eq: ['$employmentStatus', 'Active'] }, 1, 0] },
          },
        },
      },
    ]);

    const countMap = new Map(counts.map((item) => [String(item._id), item]));

    const enriched = departments.map((dept) => {
      const stats = countMap.get(String(dept._id)) || {
        totalEmployees: 0,
        activeEmployees: 0,
      };
      return {
        ...dept,
        totalEmployees: stats.totalEmployees,
        activeEmployees: stats.activeEmployees,
      };
    });

    res.json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new department (HR only).
 * POST /api/departments
 */
const createDepartment = async (req, res, next) => {
  try {
    const { name, code, description, head, isActive } = req.body;

    if (!name || !code) {
      return res.status(400).json({
        success: false,
        message: 'Department name and code are required.',
      });
    }

    const department = await Department.create({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: (description || '').trim(),
      head: head || null,
      isActive: isActive !== undefined ? isActive : true,
    });

    const populated = await Department.findById(department._id).populate(
      'head',
      'firstName lastName employeeId email designation'
    );

    res.status(201).json({
      success: true,
      message: 'Department created successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update an existing department (HR only).
 * PUT /api/departments/:id
 */
const updateDepartment = async (req, res, next) => {
  try {
    const { name, code, description, head, isActive } = req.body;
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found.',
      });
    }

    if (name !== undefined) department.name = name.trim();
    if (code !== undefined) department.code = code.trim().toUpperCase();
    if (description !== undefined) department.description = description.trim();
    if (head !== undefined) department.head = head || null;
    if (isActive !== undefined) department.isActive = isActive;

    await department.save();

    const populated = await Department.findById(department._id).populate(
      'head',
      'firstName lastName employeeId email designation'
    );

    res.json({
      success: true,
      message: 'Department updated successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a department if no employees are assigned (HR only).
 * DELETE /api/departments/:id
 */
const deleteDepartment = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found.',
      });
    }

    const assignedCount = await Employee.countDocuments({ department: department._id });
    if (assignedCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete department with ${assignedCount} assigned employee(s). Reassign employees first.`,
      });
    }

    await department.deleteOne();

    res.json({
      success: true,
      message: 'Department deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
};
