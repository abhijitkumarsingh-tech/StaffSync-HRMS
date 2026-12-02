/**
 * Format a Date object into YYYY-MM-DD using local calendar components.
 */
const toDateKey = (input = new Date()) => {
  const date = new Date(input);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Parse a YYYY-MM-DD or ISO date string into start-of-day UTC Date for consistent range comparisons.
 */
const normalizeDateOnly = (input) => {
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) {
    return null;
  }
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

/**
 * Calculate inclusive number of calendar days between startDate and endDate.
 */
const calculateLeaveDays = (startDate, endDate) => {
  const start = normalizeDateOnly(startDate);
  const end = normalizeDateOnly(endDate);
  if (!start || !end || end < start) {
    return 0;
  }
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((end - start) / msPerDay) + 1;
};

/**
 * Determine if a check-in timestamp is considered Late (after 09:30 AM).
 */
const determineCheckInStatus = (checkInDate = new Date()) => {
  const hours = checkInDate.getHours();
  const minutes = checkInDate.getMinutes();
  if (hours > 9 || (hours === 9 && minutes > 30)) {
    return 'Late';
  }
  return 'Present';
};

/**
 * Calculate hours worked between checkIn and checkOut rounded to 2 decimal places.
 */
const calculateWorkHours = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const diffMs = new Date(checkOut) - new Date(checkIn);
  if (diffMs <= 0) return 0;
  return Number((diffMs / (1000 * 60 * 60)).toFixed(2));
};

module.exports = {
  toDateKey,
  normalizeDateOnly,
  calculateLeaveDays,
  determineCheckInStatus,
  calculateWorkHours,
};
