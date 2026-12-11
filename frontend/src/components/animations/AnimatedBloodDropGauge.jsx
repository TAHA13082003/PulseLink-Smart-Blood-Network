import React from 'react';

export default function AnimatedBloodDropGauge({ progress = 100, daysRemaining = 0 }) {
  const safeProgress = Math.max(5, Math.min(100, progress));
  const fillY = 120 - (safeProgress / 100) * 105;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, margin: '14px 0', padding: 12, borderRadius: 14, background: '#faf8f6', border: '1px solid #e7e2dc' }}>
      <style>{`
        @keyframes waveMove {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50px); }
        }
      `}</style>
      <svg width="64" height="82" viewBox="0 0 100 128">
        <defs>
          <clipPath id="dropClip">
            <path d="M50 6 C50 6 12 56 12 84 C12 106 29 122 50 122 C71 122 88 106 88 84 C88 56 50 6 50 6 Z" />
          </clipPath>
        </defs>
        <path
          d="M50 6 C50 6 12 56 12 84 C12 106 29 122 50 122 C71 122 88 106 88 84 C88 56 50 6 50 6 Z"
          fill="#fff"
          stroke="#a61c3c"
          strokeWidth="4"
        />
        <g clipPath="url(#dropClip)">
          <g style={{ animation: 'waveMove 2.2s linear infinite' }}>
            <path
              d={`M0 ${fillY} Q25 ${fillY - 8} 50 ${fillY} T100 ${fillY} T150 ${fillY} L150 130 L0 130 Z`}
              fill={daysRemaining === 0 ? '#0f766e' : '#a61c3c'}
              fillOpacity="0.88"
            />
          </g>
        </g>
        <text x="50" y="92" textAnchor="middle" fill="#fff" fontSize="20" fontWeight="700">
          {progress}%
        </text>
      </svg>
      <div>
        <strong style={{ display: 'block', color: daysRemaining === 0 ? '#0f766e' : '#a61c3c' }}>
          {daysRemaining === 0 ? '100% Ready to Donate' : `${daysRemaining} days left in cooldown`}
        </strong>
        <small style={{ color: '#52525b' }}>90-day safe recovery tracker</small>
      </div>
    </div>
  );
}