import React, { useCallback, useEffect, useState } from 'react';
import { Activity, AlertTriangle, Droplets, RefreshCw, TrendingDown, TrendingMinus, TrendingUp, Users } from 'lucide-react';
import { api } from '../api';

const MONTH_NAMES = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function RiskBadge({ level }) {
  const normalized = String(level || 'low').toLowerCase();
  const styles = {
    high: { background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' },
    medium: { background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d' },
    low: { background: '#dcfce7', color: '#166534', border: '1px solid #86efac' },
  };
  return (
    <span
      className="status-chip"
      style={{
        ...(styles[normalized] || styles.low),
        textTransform: 'uppercase',
        fontWeight: 600,
      }}
    >
      {normalized} risk
    </span>
  );
}

function TrendIndicator({ trend }) {
  if (trend === 'rising') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#b91c1c', fontSize: 13 }}>
        <TrendingUp size={15} /> Rising
      </span>
    );
  }
  if (trend === 'falling') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#15803d', fontSize: 13 }}>
        <TrendingDown size={15} /> Falling
      </span>
    );
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#52525b', fontSize: 13 }}>
      <TrendingMinus size={15} /> Steady
    </span>
  );
}

export default function AnalyticsPage() {
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadForecast = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/analytics/forecast/');
      setForecast(res.data);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          'Live forecast data could not be loaded from /api/analytics/forecast/.'
      );
      setForecast(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadForecast();
  }, [loadForecast]);

  const summary = forecast?.summary || {
    total_predicted_units_30d: 0,
    total_active_donors: 0,
    high_risk_groups: [],
  };
  const groups = Array.isArray(forecast?.groups) ? forecast.groups : [];
  const targetMonthLabel = forecast?.target_month ? MONTH_NAMES[forecast.target_month] || forecast.target_month : 'Next Month';

  return (
    <main className="page">
      <div className="page-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div className="eyebrow">LIVE DEMAND & SHORTAGE ENGINE</div>
          <h1>Blood Supply & Demand Forecast.</h1>
          <p>
            Calculated dynamically from historical blood requests, active eligible donors, and seasonal demand ({targetMonthLabel} factor: {forecast?.seasonal_multiplier ?? '—'}x).
          </p>
        </div>
        <button type="button" className="btn outline small" onClick={loadForecast} disabled={loading}>
          <RefreshCw size={15} /> {loading ? 'Refreshing...' : 'Refresh Forecast'}
        </button>
      </div>

      {error && (
        <section className="panel" style={{ marginBottom: 20, borderColor: '#fca5a5' }}>
          <p className="muted" style={{ color: '#991b1b', margin: 0 }}>
            {error}
          </p>
        </section>
      )}

      <section className="stats" style={{ marginBottom: 24 }}>
        <div className="metric">
          <strong>{loading ? '…' : summary.total_predicted_units_30d}</strong>
          <span>Predicted Units (Next {forecast?.forecast_window_days || 30}d)</span>
        </div>
        <div className="metric">
          <strong>{loading ? '…' : summary.total_active_donors}</strong>
          <span>Active Eligible Donors</span>
        </div>
        <div className="metric">
          <strong>{loading ? '…' : summary.high_risk_groups?.length || 0}</strong>
          <span>High-Risk Blood Groups</span>
        </div>
        <div className="metric">
          <strong>{loading ? '…' : `${forecast?.seasonal_multiplier ?? 1}x`}</strong>
          <span>Seasonal Multiplier ({targetMonthLabel})</span>
        </div>
      </section>

      <section className="panel" style={{ marginBottom: 24 }}>
        <div className="panel-head">
          <h2>
            <AlertTriangle size={20} style={{ color: '#a61c3c', verticalAlign: 'middle' }} /> High Shortage Risk Alert
          </h2>
          <span className="count">{summary.high_risk_groups?.length || 0} critical</span>
        </div>
        {loading ? (
          <p className="muted">Evaluating shortage risk...</p>
        ) : summary.high_risk_groups?.length ? (
          <p style={{ margin: 0 }}>
            Immediate donor outreach recommended for: <strong>{summary.high_risk_groups.join(', ')}</strong>.
          </p>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            No blood groups are currently at high shortage risk based on live request and donor coverage.
          </p>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>
            <Activity size={20} style={{ color: '#0f766e', verticalAlign: 'middle' }} /> Blood Group Breakdown
          </h2>
          <span className="count">{groups.length} groups</span>
        </div>

        {loading ? (
          <p className="muted">Loading live forecast breakdown...</p>
        ) : !groups.length ? (
          <p className="muted">No forecast data available yet.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
            {groups.map((g) => (
              <div key={g.blood_group} className="mini-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="blood-pill">{g.blood_group}</span>
                  <RiskBadge level={g.shortage_risk} />
                </div>

                <div style={{ display: 'grid', gap: 6, fontSize: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Droplets size={14} /> Predicted (30d):
                    </span>
                    <strong>{g.predicted_units_next_30d} units</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Users size={14} /> Active Donors:
                    </span>
                    <strong>
                      {g.active_donors} / {g.total_donors}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="muted">Last 30d Requests:</span>
                    <span>
                      {g.recent_requests_30d} ({g.recent_units_30d} u)
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="muted">Demand Trend:</span>
                    <TrendIndicator trend={g.trend} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}