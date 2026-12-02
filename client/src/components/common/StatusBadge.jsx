const STATUS_MAP = {
  Active: 'ss-badge-success',
  Present: 'ss-badge-success',
  Approved: 'ss-badge-success',
  Completed: 'ss-badge-success',
  Pending: 'ss-badge-warning',
  Late: 'ss-badge-warning',
  Ongoing: 'ss-badge-info',
  Attending: 'ss-badge-info',
  Upcoming: 'ss-badge-teal',
  Registered: 'ss-badge-teal',
  'On Leave': 'ss-badge-info',
  Inactive: 'ss-badge-neutral',
  Cancelled: 'ss-badge-neutral',
  Absent: 'ss-badge-danger',
  Rejected: 'ss-badge-danger',
  Terminated: 'ss-badge-danger',
  hr: 'ss-badge-info',
  manager: 'ss-badge-teal',
  employee: 'ss-badge-neutral',
};

const StatusBadge = ({ status, label }) => {
  const cls = STATUS_MAP[status] || 'ss-badge-neutral';
  const display = label || status;
  return <span className={`ss-badge ${cls}`}>{display}</span>;
};

export default StatusBadge;
