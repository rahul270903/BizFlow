import React from 'react';

export function TableSkeleton({ rows = 5, cols = 6 }) {
  return (
    <div style={styles.tableCard} aria-busy="true" aria-label="Loading table data">
      <div style={styles.headerRow}>
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="skeleton-line" style={{ height: '12px', flex: 1 }} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} style={styles.bodyRow}>
          {Array.from({ length: cols }).map((__, cIdx) => (
            <div
              key={cIdx}
              className="skeleton-line"
              style={{
                height: '14px',
                flex: 1,
                opacity: 1 - rIdx * 0.12,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function KPISkeletonGrid() {
  return (
    <div style={styles.kpiGrid} aria-busy="true" aria-label="Loading dashboard metrics">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div key={idx} style={styles.kpiCard}>
          <div className="skeleton-line" style={{ height: '12px', width: '45%', marginBottom: '14px' }} />
          <div className="skeleton-line" style={{ height: '28px', width: '65%', marginBottom: '10px' }} />
          <div className="skeleton-line" style={{ height: '12px', width: '80%' }} />
        </div>
      ))}
    </div>
  );
}

const styles = {
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    border: '1px solid #D5E0EE',
    overflow: 'hidden',
  },
  headerRow: {
    display: 'flex',
    gap: '16px',
    padding: '14px 16px',
    backgroundColor: '#F8FAFC',
    borderBottom: '1px solid #D5E0EE',
  },
  bodyRow: {
    display: 'flex',
    gap: '16px',
    padding: '16px',
    borderBottom: '1px solid #E2E8F0',
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '16px',
    marginBottom: '24px',
  },
  kpiCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #D5E0EE',
    borderRadius: '12px',
    padding: '20px',
    minHeight: '118px',
  },
};
