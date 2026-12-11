import React, { useEffect, useRef } from 'react';

export default function EmergencyPosterCanvas({ request, onClose }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!request || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const W = 720, H = 900;
    canvas.width = W;
    canvas.height = H;

    // Background
    ctx.fillStyle = '#faf8f6';
    ctx.fillRect(0, 0, W, H);

    // Top Crimson Banner
    ctx.fillStyle = '#a61c3c';
    ctx.fillRect(0, 0, W, 210);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('PULSELINK · EMERGENCY BLOOD APPEAL', 48, 72);
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText(`${request.blood_group} BLOOD NEEDED`, 48, 150);

    // Urgency Pill
    ctx.fillStyle = '#881337';
    ctx.fillRect(48, 240, 220, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`PRIORITY: ${(request.level || 'URGENT').toUpperCase()}`, 68, 271);

    // Card Details
    ctx.fillStyle = '#18181b';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(`Patient: ${request.patient_name || 'Emergency Patient'}`, 48, 355);

    ctx.fillStyle = '#52525b';
    ctx.font = '26px sans-serif';
    ctx.fillText(`Units Required: ${request.units || 1} bag(s)`, 48, 415);
    ctx.fillText(`Hospital: ${request.hospital || 'Hospital'}`, 48, 465);
    ctx.fillText(`Location: ${request.hospital_address || ''}, ${request.district || ''}`, 48, 515);
    ctx.fillText(`Needed By: ${request.required_date || 'As soon as possible'}`, 48, 565);

    // Case ID Box
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e7e2dc';
    ctx.lineWidth = 2;
    ctx.fillRect(48, 630, W - 96, 130);
    ctx.strokeRect(48, 630, W - 96, 130);
    ctx.fillStyle = '#0f766e';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`Case ID: #${String(request.id || '00001').padStart(5, '0')}`, 74, 682);
    ctx.fillStyle = '#52525b';
    ctx.font = '20px sans-serif';
    ctx.fillText('Contact securely via PulseLink App (Privacy Relay Protected)', 74, 728);

    // Footer
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, H - 80, W, 80);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Every drop counts · Share to save a life · PulseLink Bangladesh', 48, H - 32);
  }, [request]);

  const downloadPng = () => {
    const link = document.createElement('a');
    link.download = `PulseLink_${request.blood_group}_Case_${request.id}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  const copyText = () => {
    const text = `🩸 URGENT ${request.blood_group} BLOOD NEEDED (${request.units} bag)\nPatient: ${request.patient_name}\nHospital: ${request.hospital}, ${request.district}\nDate: ${request.required_date}\nRespond via PulseLink Case #${request.id}`;
    navigator.clipboard?.writeText(text);
    alert('Share text copied to clipboard!');
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'grid', placeItems: 'center', zIndex: 1000, padding: 16 }}>
      <div style={{ background: '#fff', borderRadius: 20, padding: 20, maxWidth: 440, width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>Shareable Emergency Poster</h3>
          <button type="button" className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <canvas ref={canvasRef} style={{ width: '100%', borderRadius: 12, border: '1px solid #e7e2dc' }} />
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          <button type="button" className="btn full" onClick={downloadPng}>Download PNG</button>
          <button type="button" className="btn outline full" onClick={copyText}>Copy Text</button>
        </div>
      </div>
    </div>
  );
}