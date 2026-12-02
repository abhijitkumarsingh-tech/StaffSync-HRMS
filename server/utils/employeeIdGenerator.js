const Employee = require('../models/Employee');

/**
 * Generate a unique sequential Employee ID such as EMP-1001, EMP-1002.
 */
const generateEmployeeId = async () => {
  const latest = await Employee.find({ employeeId: /^EMP-\d+$/ })
    .select('employeeId')
    .lean();

  let maxNum = 1000;
  for (const emp of latest) {
    const num = parseInt(emp.employeeId.replace('EMP-', ''), 10);
    if (!Number.isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  }

  return `EMP-${maxNum + 1}`;
};

module.exports = generateEmployeeId;
