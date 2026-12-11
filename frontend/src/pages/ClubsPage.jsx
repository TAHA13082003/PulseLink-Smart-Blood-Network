import React, { useState } from 'react';
import { Award, Calendar, MapPin, ShieldCheck, Plus, Users } from 'lucide-react';

const INITIAL_CLUBS = [
  { id: 1, name: 'DU Badhan (Dhaka University)', fulfilled: 142, donors: 620, drives: 14, district: 'Dhaka' },
  { id: 2, name: 'DIU Blood Donors Club (Ashulia)', fulfilled: 118, donors: 490, drives: 11, district: 'Savar' },
  { id: 3, name: 'BUET Blood Donation Society', fulfilled: 96, donors: 380, drives: 9, district: 'Dhaka' },
  { id: 4, name: 'SUST Kin Blood Wing', fulfilled: 84, donors: 310, drives: 8, district: 'Sylhet' },
  { id: 5, name: 'CUET Blood Bank', fulfilled: 71, donors: 265, drives: 6, district: 'Chattogram' }
];

const INITIAL_DRIVES = [
  { id: 1, title: 'Winter Campus Blood Drive 2026', club: 'DIU Blood Donors Club', date: '2026-12-22', location: 'Knowledge Tower Plaza, Ashulia', target: 120 },
  { id: 2, title: 'Emergency O- & Rare Blood Camp', club: 'DU Badhan', date: '2026-12-28', location: 'TSC Auditorium, Dhaka', target: 150 }
];

export default function ClubsPage({ user, msg }) {
  const [drives, setDrives] = useState(INITIAL_DRIVES);
  const [verifyForm, setVerifyForm] = useState({ edu_email: '', university: '', student_id: '', department: '' });
  const [driveForm, setDriveForm] = useState({ title: '', club: '', date: '', location: '', target: '100' });
  const [showDriveForm, setShowDriveForm] = useState(false);

  const submitVerification = (e) => {
    e.preventDefault();
    if (!verifyForm.edu_email.endsWith('.edu.bd')) {
      msg('Please enter a valid .edu.bd university email.');
      return;
    }
    const queue = JSON.parse(localStorage.getItem('pulselink_verifications') || '[]');
    queue.unshift({
      id: Date.now(),
      name: user ? `${user.first_name} ${user.last_name}` : verifyForm.edu_email.split('@')[0],
      ...verifyForm,
      status: 'pending'
    });
    localStorage.setItem('pulselink_verifications', JSON.stringify(queue));
    setVerifyForm({ edu_email: '', university: '', student_id: '', department: '' });
    msg('Verification request submitted! Club Admin will review it in /admin.');
  };

  const createDrive = (e) => {
    e.preventDefault();
    setDrives([{ id: Date.now(), ...driveForm, target: Number(driveForm.target) }, ...drives]);
    setDriveForm({ title: '', club: '', date: '', location: '', target: '100' });
    setShowDriveForm(false);
    msg('Campus blood drive published!');
  };

  return (
    <main className="page">
      <div className="page-title">
        <div className="eyebrow">UNIVERSITY BLOOD NETWORK</div>
        <h1>Campus Clubs & Drives.</h1>
        <p>Inter-university leaderboard, .edu.bd student verification, and upcoming campus blood donation camps across Bangladesh.</p>
      </div>

      {/* Inter-University Leaderboard */}
      <section className="panel" style={{ marginBottom: 24 }}>
        <div className="panel-head">
          <h2><Award size={20} style={{ verticalAlign: 'middle', color: '#a61c3c' }} /> Inter-University Leaderboard</h2>
          <span className="status-chip">Live Rankings</span>
        </div>
        <div style={{ display: 'grid', gap: 14, marginTop: 12 }}>
          {INITIAL_CLUBS.map((c, idx) => {
            const pct = Math.round((c.fulfilled / INITIAL_CLUBS[0].fulfilled) * 100);
            return (
              <div key={c.id} style={{ padding: 14, borderRadius: 14, background: '#faf8f6', border: '1px solid #e7e2dc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <strong>#{idx + 1} {c.name}</strong>
                  <span style={{ color: '#0f766e', fontWeight: 700 }}>{c.fulfilled} cases fulfilled</span>
                </div>
                <div style={{ height: 8, borderRadius: 99, background: '#e7e2dc', overflow: 'hidden', marginBottom: 8 }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: idx === 0 ? '#a61c3c' : '#0f766e', transition: 'width 0.6s ease' }} />
                </div>
                <small style={{ color: '#52525b' }}>
                  <Users size={13} /> {c.donors} verified donors · {c.drives} active drives · {c.district}
                </small>
              </div>
            );
          })}
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
        {/* Upcoming Campus Drives */}
        <section className="panel">
          <div className="panel-head">
            <h2>Upcoming Campus Drives</h2>
            <button type="button" className="btn small" onClick={() => setShowDriveForm(!showDriveForm)}>
              <Plus size={15} /> Host Drive
            </button>
          </div>

          {showDriveForm && (
            <form onSubmit={createDrive} style={{ display: 'grid', gap: 10, marginBottom: 16, padding: 14, background: '#faf8f6', borderRadius: 12 }}>
              <input placeholder="Drive title" required value={driveForm.title} onChange={e => setDriveForm({ ...driveForm, title: e.target.value })} />
              <input placeholder="University / Club name" required value={driveForm.club} onChange={e => setDriveForm({ ...driveForm, club: e.target.value })} />
              <input type="date" required value={driveForm.date} onChange={e => setDriveForm({ ...driveForm, date: e.target.value })} />
              <input placeholder="Campus location" required value={driveForm.location} onChange={e => setDriveForm({ ...driveForm, location: e.target.value })} />
              <button type="submit" className="btn small">Publish Drive</button>
            </form>
          )}

          <div style={{ display: 'grid', gap: 12 }}>
            {drives.map(d => (
              <div key={d.id} style={{ padding: 14, borderRadius: 14, border: '1px solid #e7e2dc' }}>
                <span className="status-chip">{d.club}</span>
                <h3 style={{ margin: '8px 0 6px' }}>{d.title}</h3>
                <p style={{ margin: '4px 0', fontSize: 14 }}><Calendar size={14} /> {d.date}</p>
                <p style={{ margin: '4px 0', fontSize: 14 }}><MapPin size={14} /> {d.location}</p>
                <small style={{ color: '#0f766e', fontWeight: 600 }}>Target: {d.target} bags</small>
              </div>
            ))}
          </div>
        </section>

        {/* .edu.bd Verification Form */}
        <section className="panel">
          <div className="panel-head">
            <h2><ShieldCheck size={19} style={{ color: '#0f766e', verticalAlign: 'middle' }} /> .edu.bd Student Verification</h2>
          </div>
          <p style={{ fontSize: 14, color: '#52525b', marginBottom: 14 }}>
            Verify your campus identity to earn the <strong>Verified Student Donor</strong> badge.
          </p>
          <form onSubmit={submitVerification} style={{ display: 'grid', gap: 12 }}>
            <label className="field">
              <span>University Email (.edu.bd)</span>
              <input type="email" required placeholder="student@diu.edu.bd" value={verifyForm.edu_email} onChange={e => setVerifyForm({ ...verifyForm, edu_email: e.target.value })} />
            </label>
            <label className="field">
              <span>University Name</span>
              <input required placeholder="e.g. Daffodil International University" value={verifyForm.university} onChange={e => setVerifyForm({ ...verifyForm, university: e.target.value })} />
            </label>
            <label className="field">
              <span>Student ID</span>
              <input required placeholder="e.g. 221-15-5432" value={verifyForm.student_id} onChange={e => setVerifyForm({ ...verifyForm, student_id: e.target.value })} />
            </label>
            <label className="field">
              <span>Department / Batch</span>
              <input required placeholder="e.g. CSE - 61st Batch" value={verifyForm.department} onChange={e => setVerifyForm({ ...verifyForm, department: e.target.value })} />
            </label>
            <button type="submit" className="btn full">Submit for Verification</button>
          </form>
        </section>
      </div>
    </main>
  );
}