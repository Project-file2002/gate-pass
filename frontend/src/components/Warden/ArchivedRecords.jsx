import React, { useState } from 'react';
import StatusBadge from '../common/StatusBadge';
import SkeletonCard from '../common/SkeletonCard';

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function ArchivedRecords({ passes, loading, onSearch }) {
  const [searchId, setSearchId] = useState('');

  function handleSearch(e) {
    e.preventDefault();
    if (onSearch) onSearch(searchId.trim());
  }

  function handleClear() {
    setSearchId('');
    if (onSearch) onSearch('');
  }

  if (loading) {
    return (
      <div>
        <h3 style={styles.heading}>Archived Records</h3>
        <SkeletonCard type="table" />
      </div>
    );
  }

  return (
    <div>
      <div style={styles.header}>
        <h3 style={styles.heading}>Archived Records</h3>
        <form onSubmit={handleSearch} style={styles.searchForm}>
          <input
            placeholder="Search by Roll Number"
            value={searchId}
            onChange={e => setSearchId(e.target.value)}
            style={styles.searchInput}
          />
          <button type="submit" style={styles.searchBtn}>Search</button>
          {searchId && (
            <button type="button" onClick={handleClear} style={styles.clearBtn}>
              Clear
            </button>
          )}
        </form>
      </div>

      {!passes || passes.length === 0 ? (
        <div style={styles.emptyState}>
          <span style={styles.emptyIcon}>&#128451;</span>
          <p style={styles.emptyText}>
            {searchId ? `No records found for "${searchId}"` : 'No archived records'}
          </p>
          <p style={styles.emptySubtext}>
            {searchId ? 'Try a different roll number' : 'Approved/rejected passes will appear here'}
          </p>
        </div>
      ) : (
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>#</th>
                <th style={styles.th}>Student</th>
                <th style={styles.th}>Room</th>
                <th style={styles.th}>Destination</th>
                <th style={styles.th}>Depart</th>
                <th style={styles.th}>Return</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Approved At</th>
                <th style={styles.th}>Reason</th>
              </tr>
            </thead>
            <tbody>
              {passes.map((pass, idx) => (
                <tr
                  key={pass.passId}
                  style={{
                    ...styles.tr,
                    animation: `fadeIn 0.2s ease ${idx * 0.03}s both`,
                    background: pass.status === 'REJECTED' ? '#fff5f5' : pass.status === 'APPROVED' ? '#f0fff4' : 'transparent',
                  }}
                >
                  <td style={styles.td}>{pass.passId}</td>
                  <td style={styles.td}>{pass.studentId}</td>
                  <td style={styles.td}>{pass.roomNumber}</td>
                  <td style={styles.td}>{pass.destination}</td>
                  <td style={styles.td}>{formatDate(pass.outboundAt)}</td>
                  <td style={styles.td}>{formatDate(pass.inboundAt)}</td>
                  <td style={styles.td}>
                    <StatusBadge status={pass.status} size="sm" />
                  </td>
                  <td style={styles.td}>{formatDate(pass.approvedAt)}</td>
                  <td style={{
                    ...styles.td,
                    color: pass.rejectionReason ? '#dc3545' : '#6c757d',
                    maxWidth: '150px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {pass.rejectionReason || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={styles.tableFooter}>
            Showing {passes.length} record{passes.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: '16px', flexWrap: 'wrap', gap: '12px',
  },
  heading: {
    fontSize: '18px', fontWeight: 600, color: '#1a1a2e',
  },
  searchForm: {
    display: 'flex', gap: '8px', alignItems: 'center',
  },
  searchInput: {
    padding: '7px 12px', fontSize: '13px',
    border: '1.5px solid #ced4da', borderRadius: '6px',
    width: '200px', outline: 'none',
    transition: 'border-color 0.15s',
  },
  searchBtn: {
    padding: '7px 14px', fontSize: '13px', fontWeight: 600,
    cursor: 'pointer', border: 'none', background: '#1a1a2e',
    color: '#fff', borderRadius: '6px',
  },
  clearBtn: {
    padding: '7px 14px', fontSize: '13px', cursor: 'pointer',
    border: '1px solid #ced4da', background: '#fff',
    borderRadius: '6px', color: '#495057',
  },
  tableWrap: {
    overflowX: 'auto', background: '#fff',
    borderRadius: '10px', border: '1px solid #e9ecef',
  },
  table: {
    width: '100%', borderCollapse: 'collapse', fontSize: '13px',
  },
  th: {
    textAlign: 'left', padding: '10px 12px',
    background: '#f8f9fa', color: '#495057', fontWeight: 600,
    borderBottom: '2px solid #dee2e6',
    whiteSpace: 'nowrap', fontSize: '12px',
  },
  tr: {
    borderBottom: '1px solid #e9ecef',
    transition: 'background 0.15s',
  },
  td: {
    padding: '9px 12px', color: '#212529', verticalAlign: 'top',
  },
  tableFooter: {
    padding: '8px 12px', fontSize: '12px', color: '#adb5bd',
    borderTop: '1px solid #e9ecef', textAlign: 'right',
  },
  emptyState: {
    padding: '50px 20px', textAlign: 'center',
    background: '#fff', borderRadius: '12px',
    border: '1px dashed #ced4da',
  },
  emptyIcon: {
    fontSize: '40px', display: 'block', marginBottom: '12px',
  },
  emptyText: {
    fontSize: '15px', fontWeight: 600, color: '#495057', marginBottom: '4px',
  },
  emptySubtext: {
    fontSize: '13px', color: '#adb5bd',
  },
};

export default ArchivedRecords;
