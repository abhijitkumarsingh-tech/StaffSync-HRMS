const AttendanceBarChart = ({ data = [] }) => {
  if (!data.length) {
    return <p className="text-muted small mb-0">No attendance trend data available.</p>;
  }

  const maxTotal = Math.max(
    1,
    ...data.map((d) => (d.present || 0) + (d.late || 0) + (d.absent || 0))
  );

  return (
    <div>
      <div className="d-flex align-items-end justify-content-between gap-2" style={{ height: 190 }}>
        {data.map((item) => {
          const total = (item.present || 0) + (item.late || 0) + (item.absent || 0);
          const presentPct = (item.present / maxTotal) * 100;
          const latePct = (item.late / maxTotal) * 100;
          const absentPct = (item.absent / maxTotal) * 100;

          return (
            <div
              key={item.dateKey}
              className="flex-fill d-flex flex-column align-items-center h-100 justify-content-end"
              title={`${item.dateKey}: Present ${item.present}, Late ${item.late}, Absent ${item.absent}`}
            >
              <span className="text-muted mb-1" style={{ fontSize: '0.72rem', fontWeight: 600 }}>
                {total}
              </span>
              <div
                className="w-100 d-flex flex-column justify-content-end rounded-top overflow-hidden"
                style={{ maxWidth: 34, height: '140px', backgroundColor: 'rgba(148, 163, 184, 0.12)' }}
              >
                {item.absent > 0 && (
                  <div style={{ height: `${absentPct}%`, backgroundColor: '#ef4444' }} />
                )}
                {item.late > 0 && (
                  <div style={{ height: `${latePct}%`, backgroundColor: '#f59e0b' }} />
                )}
                {item.present > 0 && (
                  <div style={{ height: `${presentPct}%`, backgroundColor: '#10b981' }} />
                )}
              </div>
              <span className="text-muted mt-2" style={{ fontSize: '0.75rem', fontWeight: 500 }}>
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
      <div className="d-flex flex-wrap gap-3 justify-content-center mt-3 pt-2 border-top small text-muted">
        <span className="d-inline-flex align-items-center gap-1">
          <span className="rounded-circle d-inline-block" style={{ width: 10, height: 10, backgroundColor: '#10b981' }} />
          Present
        </span>
        <span className="d-inline-flex align-items-center gap-1">
          <span className="rounded-circle d-inline-block" style={{ width: 10, height: 10, backgroundColor: '#f59e0b' }} />
          Late
        </span>
        <span className="d-inline-flex align-items-center gap-1">
          <span className="rounded-circle d-inline-block" style={{ width: 10, height: 10, backgroundColor: '#ef4444' }} />
          Absent
        </span>
      </div>
    </div>
  );
};

export default AttendanceBarChart;
