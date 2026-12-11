import React, { useState } from 'react';

export default function GeoRadarPulse({ donors = [], district = 'Dhaka' }) {
  const [radius, setRadius] = useState(5);
  const rings = [1, 3, 5, 10];

  const blips = donors.slice(0, 12).map((d, i) => {
    const angle = (i * 137.5 * Math.PI) / 180;
    const dist = 18 + ((i * 17) % 68);
    return {
      id: d.id || i,
      name: d.name || 'Donor',
      group: d.blood_group || 'O+',
      available: d.available,
      x: 50 + Math.cos(angle) * (dist / 2),
      y: 50 + Math.sin(angle) * (dist / 2)
    };
  });

  return (
    <div style={{
      background: '#fff', border: '1px solid #e7e2dc', borderRadius: 20,
      padding: 20, marginBottom: 24, display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20, alignItems: 'center'
    }}>
      <style>{`
        @keyframes radarSweep {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes blipPing {
          0%, 100% { box-shadow: 0 0 0 0 rgba(15,118,110,0.55); }
          60% { box-shadow: 0 0 0 10px rgba(15,118,110,0); }
        }
      `}</style>
      <div style={{ position: 'relative', width: 220, height: 220, margin: '0 auto', borderRadius: '50%', background: 'radial-gradient(circle, #fff5f7 0%, #faf8f6 70%)', border: '1px solid #e7e2dc', overflow: 'hidden' }}>
        {[25, 50, 75, 100].map(pct => (
          <div key={pct} style={{
            position: 'absolute', left: `${(100 - pct) / 2}%`, top: `${(100 - pct) / 2}%`,
            width: `${pct}%`, height: `${pct}%`, borderRadius: '50%', border: '1px dashed rgba(166,28,60,0.22)'
          }} />
        ))}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'conic-gradient(from 0deg, rgba(166,28,60,0.22), transparent 65deg)',
          animation: 'radarSweep 3.5s linear infinite'
        }} />
        <div style={{ position: 'absolute', left: '50%', top: '50%', width: 10, height: 10, marginLeft: -5, marginTop: -5, borderRadius: '50%', background: '#a61c3c' }} />
        {blips.map(b => (
          <div
            key={b.id}
            title={`${b.name} (${b.group})`}
            style={{
              position: 'absolute', left: `${b.x}%`, top: `${b.y}%`,
              width: 11, height: 11, marginLeft: -5, marginTop: -5, borderRadius: '50%',
              background: b.available ? '#0f766e' : '#a1a1aa',
              border: '2px solid #fff',
              animation: b.available ? 'blipPing 2s infinite' : 'none'
            }}
          />
        ))}
      </div>

      <div>
        <div className="eyebrow">LIVE GEO-RADAR · {district || 'BANGLADESH'}</div>
        <h3 style={{ margin: '6px 0 8px' }}>Nearby Active Donors ({donors.length})</h3>
        <p style={{ fontSize: 14, color: '#52525b', marginBottom: 14 }}>
          Green beacons indicate donors available right now within your selected radius.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {rings.map(km => (
            <button
              key={km}
              type="button"
              onClick={() => setRadius(km)}
              className={radius === km ? 'btn small' : 'btn outline small'}
            >
              {km} km
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}