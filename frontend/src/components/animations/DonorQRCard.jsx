import React from 'react';

export default function DonorQRCard({ user, donor }) {
  if (!user) return null;
  const seed = `${user.id || 1}-${user.email || 'donor'}-${user.blood_group || 'O+'}`;
  const cells = Array.from({ length: 49 }, (_, i) => {
    const code = seed.charCodeAt(i % seed.length) + i * 17;
    return code % 2 === 0;
  });

  return (
    <div style={{
      background: 'linear-gradient(135deg, #a61c3c 0%, #6f1027 100%)',
      color: '#fff', borderRadius: 18, padding: 18, marginTop: 16,
      display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14
    }}>
      <div>
        <small style={{ opacity: 0.85, letterSpacing: 1 }}>PULSELINK DIGITAL DONOR PASS</small>
        <h3 style={{ margin: '6px 0 4px', color: '#fff' }}>{user.first_name} {user.last_name}</h3>
        <div style={{ fontSize: 13, opacity: 0.9 }}>
          Blood Group: <strong>{user.blood_group || 'Not set'}</strong> · {user.district || 'Bangladesh'}
        </div>
        <div style={{ marginTop: 8, display: 'inline-block', padding: '3px 10px', borderRadius: 99, background: 'rgba(255,255,255,0.18)', fontSize: 12 }}>
          {donor?.eligible ? '✓ Verified Eligible' : 'Recovery Period'}
        </div>
      </div>
      <div style={{ background: '#fff', padding: 8, borderRadius: 10 }}>
        <svg width="64" height="64" viewBox="0 0 7 7">
          {cells.map((on, i) => on ? (
            <rect key={i} x={i % 7} y={Math.floor(i / 7)} width="1" height="1" fill="#18181b" />
          ) : null)}
        </svg>
      </div>
    </div>
  );
}