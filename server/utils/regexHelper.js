/**
 * Escape special regular expression characters from user-supplied search strings
 * to prevent MongoDB regex syntax errors and ReDoS issues.
 */
const escapeRegex = (value = '') => {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

module.exports = { escapeRegex };
