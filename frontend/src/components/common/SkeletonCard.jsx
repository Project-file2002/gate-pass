import React from 'react';

function SkeletonCard({ lines = 4, type = 'card' }) {
  if (type === 'table') {
    return (
      <div style={{ padding: '20px', background: '#fff', borderRadius: '10px', border: '1px solid #e9ecef' }}>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} style={{ display: 'flex', gap: '16px', marginBottom: '12px' }}>
            {Array.from({ length: 6 }).map((_, j) => (
              <div key={j} style={skeletonStyle({ width: j === 1 ? '120px' : '80px' })} />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div style={{
      background: '#fff',
      borderRadius: '10px',
      border: '1px solid #e9ecef',
      overflow: 'hidden',
    }}>
      <div style={{ padding: '10px 14px', background: '#f8f9fa', borderBottom: '1px solid #e9ecef' }}>
        <div style={skeletonStyle({ width: '60%', height: '14px' })} />
      </div>
      <div style={{ padding: '12px 14px' }}>
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} style={{ ...skeletonStyle({ width: `${70 + Math.random() * 30}%`, height: '12px' }), marginBottom: '8px' }} />
        ))}
      </div>
      <div style={{ display: 'flex', borderTop: '1px solid #e9ecef' }}>
        <div style={{ flex: 1, padding: '12px', ...skeletonStyle({ width: '100%', height: '16px', borderRadius: 0 }) }} />
        <div style={{ flex: 1, padding: '12px', ...skeletonStyle({ width: '100%', height: '16px', borderRadius: 0, borderLeft: '1px solid #e9ecef' }) }} />
      </div>
    </div>
  );
}

function skeletonStyle({ width, height = '12px', borderRadius = '4px' }) {
  return {
    width,
    height,
    borderRadius,
    background: 'linear-gradient(90deg, #e9ecef 25%, #f8f9fa 50%, #e9ecef 75%)',
    backgroundSize: '200% 100%',
    animation: 'pulse 1.5s ease-in-out infinite',
  };
}

export default SkeletonCard;
