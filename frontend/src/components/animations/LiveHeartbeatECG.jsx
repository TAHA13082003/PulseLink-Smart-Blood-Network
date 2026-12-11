import React from 'react';

export default function LiveHeartbeatECG({ critical = false, height = 56 }) {
  const color = critical ? '#dc2626' : '#a61c3c';
  const duration = critical ? '1.3s' : '2.4s';

  return (
    <div style={{ width: '100%', overflow: 'hidden', lineHeight: 0 }} aria-hidden="true">
      <style>{`
        @keyframes ecgDraw {
          0% { stroke-dashoffset: 900; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes ecgPulseDot {
          0%, 100% { opacity: 0.4; transform: scale(0.9); }
          50% { opacity: 1; transform: scale(1.25); }
        }
      `}</style>
      <svg viewBox="0 0 900 80" width="100%" height={height} preserveAspectRatio="none">
        <defs>
          <linearGradient id="ecgGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={color} stopOpacity="0.1" />
            <stop offset="65%" stopColor={color} stopOpacity="0.95" />
            <stop offset="100%" stopColor={color} stopOpacity="1" />
          </linearGradient>
        </defs>
        <path
          d="M0,45 L140,45 L165,45 L180,35 L195,52 L212,10 L230,72 L246,45 L280,45 L420,45 L445,45 L460,35 L475,52 L492,10 L510,72 L526,45 L560,45 L700,45 L725,45 L740,35 L755,52 L772,10 L790,72 L806,45 L900,45"
          fill="none"
          stroke={color}
          strokeOpacity="0.15"
          strokeWidth="2"
        />
        <path
          d="M0,45 L140,45 L165,45 L180,35 L195,52 L212,10 L230,72 L246,45 L280,45 L420,45 L445,45 L460,35 L475,52 L492,10 L510,72 L526,45 L560,45 L700,45 L725,45 L740,35 L755,52 L772,10 L790,72 L806,45 L900,45"
          fill="none"
          stroke="url(#ecgGrad)"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="900"
          style={{ animation: `ecgDraw ${duration} linear infinite` }}
        />
      </svg>
    </div>
  );
}