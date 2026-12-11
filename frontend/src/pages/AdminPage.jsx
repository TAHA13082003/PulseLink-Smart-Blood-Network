import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { api } from '../api';

function isAdminUser(user) {
  if (!user) return false;
  const role = String(user.role || '').toLowerCase();
  return Boolean(
    user.is_staff ||
      user.is_superuser ||
      ['admin', 'club_admin', 'superadmin'].includes(role)
  );
}

export default function AdminPage({ user, msg, onNavigate }) {
  const [queue, setQueue] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [notes, setNotes] = useState({});

  const allowed = isAdminUser(user);

  const loadAdminData = useCallback(async () => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [verRes, reqRes] = await Promise.all([
        api.get('/admin/verifications/'),
        api.get('/requests/'),
      ]);
      setQueue(verRes.data.results || verRes.data || []);
      setRequests(reqRes.data.results || reqRes.data || []);
    } catch (err) {
      if (err?.response?.status === 403) {
        msg?.('Admin or club moderator permission required.');
      } else {
        msg?.('Failed to load admin console data.');
      }
      setQueue([]);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [allowed, msg]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleDecision = async (id, actionType) => {
    setBusyId(id);
    try {
      const res = await api.post(`/admin/verifications/${id}/decision/`, {
        decision: actionType, // 'approve' or 'reject'
        review_note: (notes[id] || '').trim(),
      });
      setQueue(prev => prev.map(item => (item.id === id ? res.data : item)));
      msg?.(
        actionType === 'approve'
          ? 'Student verification approved and database updated.'
          : 'Student verification rejected.'
      );
    } catch (err) {
      msg?.(err?.response?.data?.detail || 'Could not process verification decision.');
    } finally {
      setBusyId(null);
    }
  };

  const flagRequest = async (id) => {
    if (!window.confirm('Remove / flag this request for moderation?')) return;
    try {
      await api.delete(`/requests/${id}/`);
      setRequests(prev => prev.filter(r => r.id !== id));
      msg?.('Request removed from board.');
    } catch (err) {
      msg?.(err?.response?.data?.detail || 'Only request owner or staff can delete via API.');
    }
  };

  if (!allowed) {
    return (
      <main className="page">
        <div className="page-title">
          <div className="eyebrow">RESTRICTED ACCESS</div>
          <h1>Admin Console Locked.</h1>
          <p>Only verified club administrators or staff can review student verifications.</p>
        </div>
        <section className="panel">
          <p className="muted">You do not have permission to view this page.</p>
          {onNavigate && (
            <button type="button" className="btn" onClick={() => onNavigate('/')}>
              Back to Home
            </button>
          )}
        </section>
      </main>
    );
  }

  const pendingCount = queue.filter(q => q.status === 'pending').length;

  return (
    <main className="page">
      <div className="page-title">
        <div className="eyebrow">CLUB ADMIN CONSOLE</div>
        <h1>Verification & Moderation.</h1>
        <p>Approve .edu.bd student donor badges and monitor active emergency blood requests.</p>
      </div>

      <section className="panel" style={{ marginBottom: 24 }}>
        <div className="panel-head">
          <h2>
            <ShieldCheck size={20} style={{ color: '#0f766e', verticalAlign: 'middle' }} /> Student Verification Queue
          </h2>
          <span className="count">{pendingCount} pending</span>
        </div>

        {loading ? (
          <p className="muted">Loading verification queue...</p>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {queue.map(q => (
              <div key={q.id} className="mini-row" style={{ alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <strong>{q.user_name || q.user_email || `User #${q.user}`}</strong>{' '}
                  <span className="status-chip">{q.status}</span>
                  <small style={{ display: 'block', color: '#52525b' }}>
                    {q.edu_email}
                    {q.university_name ? ` · ${q.university_name}` : ''}
                    {q.student_id ? ` (${q.student_id})` : ''}
                    {q.batch ? ` · Batch ${q.batch}` : ''}
                  </small>
                  {q.review_note && (
                    <small style={{ display: 'block', color: '#3f3f46' }}>
                      Note: {q.review_note}
                    </small>
                  )}
                </div>

                {q.status === 'pending' && (
                  <div className="inline-actions" style={{ alignItems: 'center', gap: 8 }}>
                    <input
                      type="text"
                      placeholder="Optional review note"
                      value={notes[q.id] || ''}
                      onChange={e => setNotes(prev => ({ ...prev, [q.id]: e.target.value }))}
                      style={{ padding: '6px 10px', fontSize: 13 }}
                    />
                    <button
                      type="button"
                      className="btn small"
                      disabled={busyId === q.id}
                      onClick={() => handleDecision(q.id, 'approve')}
                    >
                      <CheckCircle size={14} /> Approve
                    </button>
                    <button
                      type="button"
                      className="btn outline small"
                      disabled={busyId === q.id}
                      onClick={() => handleDecision(q.id, 'reject')}
                    >
                      <XCircle size={14} /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
            {!queue.length && <p className="muted">No student verification requests found.</p>}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>
            <AlertTriangle size={20} style={{ color: '#a61c3c', verticalAlign: 'middle' }} /> Active Request Oversight
          </h2>
          <span className="count">{requests.length}</span>
        </div>
        <div style={{ display: 'grid', gap: 10 }}>
          {requests.map(r => (
            <div key={r.id} className="mini-row">
              <div>
                <strong>{r.blood_group} · {r.patient_name}</strong>
                <small style={{ display: 'block', color: '#52525b' }}>
                  {r.hospital}, {r.district} · {r.level}
                </small>
              </div>
              <button type="button" className="text-danger" onClick={() => flagRequest(r.id)}>
                Flag / Remove
              </button>
            </div>
          ))}
          {!requests.length && <p className="muted">No active requests to moderate.</p>}
        </div>
      </section>
    </main>
  );
}