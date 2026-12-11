import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Heart, Search, Plus, Users, LogOut, Bell, MapPin, Clock, CheckCircle, MessageCircle, ArrowRight, Droplet, ShieldCheck, LayoutDashboard } from 'lucide-react';
import { motion } from 'framer-motion';
import './style.css';
import { api, API } from './api';
import { LanguageProvider, useLang } from './i18n/translations';
import { BLOOD_GROUPS as groups, BANGLADESH_DISTRICTS as districts, getCompatibleDonorGroups } from './utils/bloodIntelligence';
import LiveHeartbeatECG from './components/animations/LiveHeartbeatECG';
import GeoRadarPulse from './components/animations/GeoRadarPulse';
import AnimatedBloodDropGauge from './components/animations/AnimatedBloodDropGauge';
import EmergencyPosterCanvas from './components/animations/EmergencyPosterCanvas';
import DonorQRCard from './components/animations/DonorQRCard';
import ClubsPage from './pages/ClubsPage';
import AdminPage from './pages/AdminPage';
import AnalyticsPage from './pages/AnalyticsPage';

function isAdminUser(user) {
  if (!user) return false;
  const role = String(user.role || '').toLowerCase();
  return Boolean(
    user.is_staff ||
      user.is_superuser ||
      ['admin', 'club_admin', 'superadmin'].includes(role)
  );
}

function AdminRouteWrapper({ user, msg }) {
  const nav = useNavigate();
  return <AdminPage user={user} msg={msg} onNavigate={(path) => nav(path)} />;
}

function App() {
  const { lang, toggleLang, t } = useLang();
  const [user, setUser] = useState(null);
  const [notice, setNotice] = useState('');

  const msg = (s) => {
    setNotice(s);
    setTimeout(() => setNotice(''), 3500);
  };

  const refresh = async () => {
    try {
      const r = await api.get('/me/');
      setUser(r.data);
      return r.data;
    } catch {
      localStorage.removeItem('access');
      localStorage.removeItem('refresh');
      setUser(null);
      return null;
    }
  };

  useEffect(() => {
    const expired = () => {
      setUser(null);
      msg('Your session expired. Please sign in again.');
    };
    window.addEventListener('pulselink:auth-expired', expired);
    const restore = async () => {
      try {
        if (!localStorage.getItem('access') && localStorage.getItem('refresh')) {
          const tokenResponse = await axios.post(`${API}/auth/refresh/`, { refresh: localStorage.getItem('refresh') });
          if (tokenResponse.data?.access) localStorage.setItem('access', tokenResponse.data.access);
          if (tokenResponse.data?.refresh) localStorage.setItem('refresh', tokenResponse.data.refresh);
        }
        if (localStorage.getItem('access')) await refresh();
      } catch {
        localStorage.removeItem('access');
        localStorage.removeItem('refresh');
        setUser(null);
      }
    };
    restore();
    return () => window.removeEventListener('pulselink:auth-expired', expired);
  }, []);

  const logout = () => {
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    setUser(null);
    msg('You have been logged out.');
  };

  return (
    <BrowserRouter>
      <div className="app">
        <header>
          <Link to="/" className="brand">
            <span className="brand-icon"><Heart fill="white" /></span>
            <span>Pulse<span>Link</span><small>{t('brandSub')}</small></span>
          </Link>
          <nav>
            <Link to="/donors">{t('navDonors')}</Link>
            <Link to="/requests">{t('navRequests')}</Link>
            <Link to="/clubs">{t('navClubs')}</Link>
            <Link to="/analytics">{t('navAnalytics')}</Link>
            {isAdminUser(user) && <Link to="/admin">Admin</Link>}
          </nav>
          <div className="nav-actions">
            <button type="button" className="lang" onClick={toggleLang}>
              {lang === 'EN' ? 'বাংলা' : 'EN'}
            </button>
            {user ? (
              <>
                <Link className="nav-dash" to="/dashboard"><LayoutDashboard size={17} /> {t('navDashboard')}</Link>
                <Link className="icon-btn" title="Notifications" to="/dashboard"><Bell size={18} /></Link>
                <button type="button" className="icon-btn" onClick={logout} title="Logout"><LogOut size={18} /></button>
              </>
            ) : (
              <>
                <Link className="login" to="/auth">{t('navLogin')}</Link>
                <Link className="btn small" to="/auth?mode=register">{t('navJoin')}</Link>
              </>
            )}
          </div>
        </header>
        {notice && <div className="toast">{notice}</div>}
        <Routes>
          <Route path="/" element={<Home user={user} />} />
          <Route path="/auth" element={<Auth onLogin={(profile) => { setUser(profile); msg('Welcome to PulseLink!'); }} />} />
          <Route path="/donors" element={<Donors user={user} msg={msg} />} />
          <Route path="/requests" element={<Requests user={user} msg={msg} />} />
          <Route path="/requests/:id" element={<CaseRoom user={user} msg={msg} />} />
          <Route path="/dashboard" element={<Dashboard user={user} refresh={refresh} msg={msg} />} />
          <Route path="/clubs" element={<ClubsPage user={user} msg={msg} />} />
          <Route path="/admin" element={<AdminRouteWrapper user={user} msg={msg} />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="*" element={<Home user={user} />} />
        </Routes>
        <footer>
          <div className="brand">
            <span className="brand-icon"><Heart fill="white" /></span>
            <span>Pulse<span>Link</span><small>EVERY DROP COUNTS</small></span>
          </div>
          <p>Connecting donors. Saving lives. Built for Bangladesh.</p>
          <small>© 2026 PulseLink. Demo platform — always follow hospital screening and crossmatching.</small>
        </footer>
      </div>
    </BrowserRouter>
  );
}

function Home() {
  const { t } = useLang();
  const [stats, setStats] = useState({ donors: 0, requests: 0, completed: 0 });
  useEffect(() => {
    api.get('/stats/').then(r => setStats(r.data)).catch(() => {});
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse-dot" /> {t('heroEyebrow')}</div>
          <h1>{t('heroTitle1')}<br /><em>{t('heroTitle2')}</em> <span>{t('heroTitle3')}</span></h1>
          <p>{t('heroSub')}</p>
          <div className="hero-actions">
            <Link className="btn" to="/requests">{t('btnRequestBlood')} <ArrowRight size={18} /></Link>
            <Link className="btn outline" to="/donors">{t('btnFindDonor')} <Search size={17} /></Link>
          </div>
          <div className="trust"><ShieldCheck size={17} /> {t('trustLine')}</div>
        </div>
        <div className="hero-art">
          <div className="orbit orbit1" />
          <div className="orbit orbit2" />
          <div className="heart-core"><Heart size={92} fill="white" strokeWidth={1.3} /><span className="ecg">〰</span></div>
          <div className="float-card fc1"><Droplet color="#a61c3c" /><b>Every drop</b><small>makes a difference</small></div>
          <div className="float-card fc2"><span className="live" /> <b>Live network</b><small>Community connected</small></div>
        </div>
      </section>
      <LiveHeartbeatECG critical={stats.requests > 0} />
      <section className="stats">
        <Metric n={stats.donors} label={t('statDonors')} />
        <Metric n={stats.requests} label={t('statRequests')} />
        <Metric n={stats.completed} label={t('statCompleted')} />
        <Metric n="8" label={t('statGroups')} />
      </section>
      <section className="section">
        <div className="section-head">
          <div>
            <div className="eyebrow">HOW IT WORKS</div>
            <h2>Help is closer than<br />you think.</h2>
          </div>
          <p>From urgent requests to a confirmed connection, every step is designed to be clear and dependable.</p>
        </div>
        <div className="steps">
          <Step n="01" title="Share the need" text="Create a blood request with group, hospital and timing details." />
          <Step n="02" title="Find a match" text="Discover compatible donors by blood group and location." />
          <Step n="03" title="Connect securely" text="Send a contact request. Donors choose to accept before messaging opens." />
        </div>
      </section>
      <section className="cta">
        <div>
          <div className="eyebrow light">BE SOMEONE'S LIFELINE</div>
          <h2>Your one step can<br />save a life.</h2>
          <p>Join a growing community of people ready to help.</p>
        </div>
        <div className="cta-buttons">
          <Link className="btn white" to="/auth?mode=register">Become a donor <ArrowRight size={18} /></Link>
          <Link className="cta-link" to="/requests">Explore emergency requests →</Link>
        </div>
      </section>
    </>
  );
}

function Metric({ n, label }) {
  return <div className="metric"><strong>{n}</strong><span>{label}</span></div>;
}

function Step({ n, title, text }) {
  return (
    <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="step">
      <span>{n}</span><h3>{title}</h3><p>{text}</p>
    </motion.div>
  );
}

function Auth({ onLogin }) {
  const nav = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mode, setMode] = useState(searchParams.get('mode') === 'register' ? 'register' : 'login');
  const [kind, setKind] = useState('public');
  const [form, setForm] = useState({ role: 'public' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMode(searchParams.get('mode') === 'register' ? 'register' : 'login');
    setError('');
  }, [searchParams]);

  const change = e => setForm(v => ({ ...v, [e.target.name]: e.target.value }));

  const switchMode = next => {
    setMode(next);
    setError('');
    setForm(next === 'register' ? { role: kind === 'student' ? 'student' : 'public' } : {});
    setSearchParams(next === 'register' ? { mode: 'register' } : {});
  };

  const readableError = err => {
    const data = err?.response?.data;
    if (!data) return err?.message || 'Could not connect to PulseLink. Check that backend is running.';
    if (typeof data === 'string') return data;
    return Object.entries(data).map(([k, v]) => {
      const value = Array.isArray(v) ? v.join(' ') : typeof v === 'object' ? JSON.stringify(v) : String(v);
      return `${k === 'non_field_errors' ? '' : k + ': '}${value}`;
    }).join(' ');
  };

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError('');
    const email = form.email?.trim().toLowerCase();
    if (!email || !form.password) { setError('Email and password are required.'); return; }
    if (mode === 'register') {
      if (!form.first_name?.trim() || !form.last_name?.trim()) { setError('Please enter your first and last name.'); return; }
      if (form.password.length < 8) { setError('Password must contain at least 8 characters.'); return; }
      if (form.password !== form.confirm_password) { setError('Passwords do not match.'); return; }
      if (!form.phone?.trim()) { setError('Please enter your phone number.'); return; }
      if (kind === 'student' && (!form.university?.trim() || !form.student_id?.trim() || !form.batch?.trim())) {
        setError('Student registration requires university, student ID and batch.');
        return;
      }
    }
    setBusy(true);
    let accountCreated = false;
    try {
      if (mode === 'register') {
        const payload = { ...form, email, username: email, role: kind === 'student' ? 'student' : 'public' };
        await api.post('/auth/register/', payload);
        accountCreated = true;
      }
      const tokenResponse = await api.post('/auth/token/', { email, password: form.password });
      if (!tokenResponse.data?.access || !tokenResponse.data?.refresh) {
        throw new Error('Authentication token was not returned by the server.');
      }
      localStorage.setItem('access', tokenResponse.data.access);
      localStorage.setItem('refresh', tokenResponse.data.refresh);
      const profile = await api.get('/me/');
      await onLogin(profile.data);
      nav('/dashboard', { replace: true });
    } catch (err) {
      if (!accountCreated) {
        localStorage.removeItem('access');
        localStorage.removeItem('refresh');
      }
      if (accountCreated) {
        setMode('login');
        setSearchParams({});
        setError('Your account was created, but automatic sign-in did not complete. Please sign in with the same email and password. ' + readableError(err));
      } else {
        setError(readableError(err));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-wrap">
      <div className="auth-aside">
        <div className="eyebrow light">A COMMUNITY THAT CARES</div>
        <h2>Be the reason<br />someone gets<br /><em>another chance.</em></h2>
        <p>One verified connection at a time. PulseLink makes blood donation coordination more human.</p>
        <div className="auth-quote"><Heart fill="white" /> “The gift of blood is the gift of life.”</div>
      </div>
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="eyebrow">WELCOME TO PULSELINK</div>
        <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
        <p>{mode === 'login' ? 'Sign in to continue to your dashboard.' : 'Join the network and make a difference.'}</p>
        {mode === 'register' && (
          <>
            <div className="switch-row">
              <button type="button" className={kind === 'public' ? 'selected' : ''} onClick={() => { setKind('public'); setForm(v => ({ ...v, role: 'public' })); setError(''); }}>General public</button>
              <button type="button" className={kind === 'student' ? 'selected' : ''} onClick={() => { setKind('student'); setForm(v => ({ ...v, role: 'student' })); setError(''); }}>Student</button>
            </div>
            <div className="two">
              <Field label="First name" name="first_name" value={form.first_name || ''} onChange={change} required />
              <Field label="Last name" name="last_name" value={form.last_name || ''} onChange={change} required />
            </div>
          </>
        )}
        <Field label="Email address" name="email" type="email" value={form.email || ''} onChange={change} required />
        <Field label="Password" name="password" type="password" value={form.password || ''} onChange={change} required />
        {mode === 'register' && (
          <>
            <div className="password-hint">Use at least 8 characters.</div>
            <Field label="Confirm password" name="confirm_password" type="password" value={form.confirm_password || ''} onChange={change} required />
            <div className="two">
              <Field label="Phone number" name="phone" value={form.phone || ''} onChange={change} required />
              <Select label="Blood group" name="blood_group" options={groups} value={form.blood_group || ''} onChange={change} />
            </div>
            <div className="two">
              <Select label="District" name="district" options={districts} value={form.district || ''} onChange={change} />
              <Field label="Area" name="area" value={form.area || ''} onChange={change} />
            </div>
            {kind === 'student' && (
              <>
                <Field label="University" name="university" value={form.university || ''} onChange={change} required />
                <div className="two">
                  <Field label="Student ID" name="student_id" value={form.student_id || ''} onChange={change} required />
                  <Field label="Batch" name="batch" value={form.batch || ''} onChange={change} required />
                </div>
              </>
            )}
          </>
        )}
        <button type="submit" className="btn full" disabled={busy}>
          {busy ? (mode === 'login' ? 'Signing in…' : 'Creating account…') : mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={17} />
        </button>
        {error && <div className="error" role="alert">{error}</div>}
        <div className="auth-switch">
          {mode === 'login' ? "Don't have an account? " : 'Already registered? '}
          <button type="button" onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'Create one' : 'Sign in'}
          </button>
        </div>
      </form>
    </main>
  );
}

function Field({ label, name, type = 'text', value, onChange, required = false, ...rest }) {
  const controlled = value !== undefined ? { value, onChange } : {};
  return (
    <label className="field">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        {...controlled}
        required={required}
        autoComplete={name === 'password' ? 'current-password' : name === 'email' ? 'email' : 'on'}
        {...rest}
      />
    </label>
  );
}

function Select({ label, name, options, value, onChange, required = false }) {
  const controlled = value !== undefined ? { value, onChange } : {};
  return (
    <label className="field">
      <span>{label}</span>
      <select name={name} {...controlled} required={required}>
        <option value="">Select</option>
        {options.map(x => <option key={x} value={x}>{x}</option>)}
      </select>
    </label>
  );
}

function Donors({ user, msg }) {
  const { t } = useLang();
  const [data, setData] = useState([]);
  const [filters, setFilters] = useState({ blood_group: '', district: '', q: '', eligible: 'true' });
  const [autoMatch, setAutoMatch] = useState(true);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const compatible = autoMatch && filters.blood_group ? getCompatibleDonorGroups(filters.blood_group) : null;
      const queryFilters = { ...filters };
      if (compatible) delete queryFilters.blood_group;
      const p = new URLSearchParams(Object.fromEntries(Object.entries(queryFilters).filter(([, v]) => v)));
      const r = await api.get('/donors/?' + p);
      const rows = r.data.results || r.data;
      setData(compatible ? rows.filter(d => compatible.includes(d.blood_group)) : rows);
    } catch {
      setData([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [autoMatch]);

  const update = e => setFilters({ ...filters, [e.target.name]: e.target.value });

  async function contact(d) {
    if (!user) { msg('Please log in to request donor contact.'); return; }
    try {
      const r = await api.get('/requests/?mine=true');
      const list = r.data.results || r.data;
      if (!list.length) { msg('Create a blood request first, then request donor contact.'); return; }
      await api.post('/contacts/', { request: list[0].id, donor: d.id });
      msg('Contact request sent. The donor will be notified.');
    } catch (e) {
      msg(e.response?.data?.detail || 'Could not send contact request.');
    }
  }

  return (
    <main className="page">
      <PageTitle eyebrow="THE DONOR COMMUNITY" title={t('donorsTitle')} sub={t('donorsSub')} />
      <div className="filter-bar">
        <input name="q" placeholder={t('searchPlaceholder')} value={filters.q} onChange={update} />
        <select name="blood_group" value={filters.blood_group} onChange={update}>
          <option value="">{t('allGroups')}</option>
          {groups.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
        <select name="district" value={filters.district} onChange={update}>
          <option value="">{t('allDistricts')}</option>
          {districts.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
        <button type="button" className="btn" onClick={load}><Search size={16} /> {t('btnSearch')}</button>
      </div>

      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 16, fontSize: 14, cursor: 'pointer' }}>
        <input type="checkbox" checked={autoMatch} onChange={e => setAutoMatch(e.target.checked)} />
        <span>{t('compatToggle')}</span>
        {autoMatch && filters.blood_group && (
          <strong style={{ color: '#a61c3c' }}>
            ({t('compatHint')} {getCompatibleDonorGroups(filters.blood_group).join(', ')})
          </strong>
        )}
      </label>

      <GeoRadarPulse donors={data} district={filters.district || 'Dhaka'} />

      {loading ? <p>Loading donors…</p> : (
        <div className="cards">
          {data.map(d => (
            <div className="donor-card" key={d.id}>
              <div className="donor-top">
                <div className="avatar">{d.name?.[0] || 'D'}</div>
                <span className="blood-pill">{d.blood_group}</span>
              </div>
              <h3>{d.name}</h3>
              <p><MapPin size={14} /> {d.area || d.district}, {d.district}</p>
              <p><Users size={14} /> {d.university || 'Community donor'}</p>
              <div className="status-line">
                <span className="good"><CheckCircle size={14} /> {d.eligible ? t('eligible') : t('recovery')}</span>
                <span className={d.available ? 'good' : 'muted'}>{d.available ? t('available') : t('unavailable')}</span>
              </div>
              <button type="button" className="btn full" disabled={!d.eligible || !d.available} onClick={() => contact(d)}>
                {t('btnRequestContact')} <MessageCircle size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
      {!loading && !data.length && <Empty text="No matching donors found. Try another blood group or district." />}
      <p className="disclaimer">Compatibility and eligibility are preliminary indicators only. Final donation approval, blood typing and crossmatching must be completed by qualified hospital staff.</p>
    </main>
  );
}

function PageTitle({ eyebrow, title, sub }) {
  return <div className="page-title"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{sub}</p></div>;
}

function Empty({ text }) {
  return <div className="empty"><Droplet size={28} /><p>{text}</p></div>;
}

const initialReqForm = {
  patient_name: '',
  blood_group: '',
  units: '1',
  level: 'urgent',
  hospital: '',
  hospital_address: '',
  district: '',
  area: '',
  required_date: '',
  required_time: '',
  contact_name: '',
  contact_phone: '',
  details: ''
};

function Requests({ user, msg }) {
  const { t } = useLang();
  const [data, setData] = useState([]);
  const [show, setShow] = useState(false);
  const [posterReq, setPosterReq] = useState(null);
  const [f, setF] = useState({ blood_group: '', level: '', district: '' });
  const [reqForm, setReqForm] = useState(initialReqForm);
  const [mine, setMine] = useState(false);
  const [busy, setBusy] = useState(false);

  async function load(overrideFilters) {
    const activeFilters = overrideFilters !== undefined ? overrideFilters : f;
    try {
      const clean = Object.fromEntries(Object.entries(activeFilters).filter(([, v]) => v));
      const p = new URLSearchParams({ ...clean, ...(mine ? { mine: 'true' } : {}) });
      const r = await api.get('/requests/?' + p);
      setData(r.data.results || r.data);
    } catch {
      setData([]);
    }
  }

  useEffect(() => { load(); }, [mine]);

  const ch = e => setF({ ...f, [e.target.name]: e.target.value });
  const chReq = e => setReqForm(v => ({ ...v, [e.target.name]: e.target.value }));

  async function create(e) {
    e.preventDefault();
    setBusy(true);
    const obj = {
      ...reqForm,
      units: Number(reqForm.units || 1),
      required_time: reqForm.required_time || null
    };
    try {
      await api.post('/requests/', obj);
      msg('Blood request published successfully.');
      setReqForm(initialReqForm);
      setShow(false);
      load();
    } catch (err) {
      msg(Object.values(err.response?.data || {}).flat().join(' ') || 'Could not create request.');
    } finally {
      setBusy(false);
    }
  }

  async function cancel(id) {
    if (!confirm('Cancel this blood request?')) return;
    try {
      await api.delete(`/requests/${id}/`);
      msg('Request cancelled.');
      load();
    } catch {
      msg('Unable to cancel request.');
    }
  }

  return (
    <main className="page">
      <PageTitle eyebrow="EMERGENCY BLOOD BOARD" title={t('requestsTitle')} sub="Browse active requests or create a request for someone who needs blood. Please provide accurate hospital and contact details." />
      <div className="toolbar">
        <div className="filter-bar compact">
          <select name="blood_group" value={f.blood_group} onChange={ch}>
            <option value="">{t('allGroups')}</option>
            {groups.map(x => <option key={x} value={x}>{x}</option>)}
          </select>
          <select name="level" value={f.level} onChange={ch}>
            <option value="">All urgency levels</option>
            <option value="critical">Critical</option>
            <option value="urgent">Urgent</option>
            <option value="planned">Planned</option>
          </select>
          <select name="district" value={f.district} onChange={ch}>
            <option value="">{t('allDistricts')}</option>
            {districts.map(x => <option key={x} value={x}>{x}</option>)}
          </select>
          <button type="button" className="btn" onClick={() => load()}><Search size={16} /> Apply</button>
          <button type="button" className="btn outline" onClick={() => { const empty = { blood_group: '', level: '', district: '' }; setF(empty); load(empty); }}>Clear</button>
        </div>
        <div className="toolbar-right">
          <button type="button" className={`tab ${mine ? '' : 'active'}`} onClick={() => setMine(false)}>{t('tabAll')}</button>
          <button type="button" className={`tab ${mine ? 'active' : ''}`} onClick={() => setMine(true)}>{t('tabMine')}</button>
          <button type="button" className="btn" onClick={() => user ? setShow(!show) : msg('Please log in before creating a request.')}>
            <Plus size={17} /> {t('btnNewRequest')}
          </button>
        </div>
      </div>

      {show && (
        <form className="request-form" onSubmit={create}>
          <div className="form-heading">
            <h2>Create blood request</h2>
            <button type="button" className="icon-btn" onClick={() => setShow(false)}>✕</button>
          </div>
          <div className="form-grid">
            <Field label="Patient name" name="patient_name" value={reqForm.patient_name} onChange={chReq} required />
            <Select label="Blood group" name="blood_group" options={groups} value={reqForm.blood_group} onChange={chReq} required />
            <Field label="Units / bags" name="units" type="number" min="1" value={reqForm.units} onChange={chReq} required />
            <Select label="Emergency level" name="level" options={['critical', 'urgent', 'planned']} value={reqForm.level} onChange={chReq} required />
            <Field label="Hospital name" name="hospital" value={reqForm.hospital} onChange={chReq} required />
            <Field label="Hospital address" name="hospital_address" value={reqForm.hospital_address} onChange={chReq} required />
            <Select label="District" name="district" options={districts} value={reqForm.district} onChange={chReq} required />
            <Field label="Area" name="area" value={reqForm.area} onChange={chReq} />
            <Field label="Required date" name="required_date" type="date" value={reqForm.required_date} onChange={chReq} required />
            <Field label="Required time" name="required_time" type="time" value={reqForm.required_time} onChange={chReq} />
            <Field label="Contact person" name="contact_name" value={reqForm.contact_name} onChange={chReq} required />
            <Field label="Contact phone" name="contact_phone" value={reqForm.contact_phone} onChange={chReq} required />
          </div>
          <label className="field">
            <span>Additional information</span>
            <textarea name="details" rows="3" value={reqForm.details} onChange={chReq} />
          </label>
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'Publishing…' : t('btnPublish')} <ArrowRight size={17} />
          </button>
        </form>
      )}

      <div className="request-list">
        {data.map(r => (
          <article className="request-card" key={r.id}>
            <div className="request-blood">{r.blood_group}<small>{r.units} unit{r.units > 1 ? 's' : ''}</small></div>
            <div className="request-main">
              <div className="request-meta">
                <span className={`urgency ${r.level}`}>{r.level}</span>
                <span className="muted">#{String(r.id).padStart(5, '0')}</span>
              </div>
              <h3>{r.patient_name}</h3>
              <p><MapPin size={14} /> {r.hospital}, {r.district}</p>
              <p><Clock size={14} /> Needed {r.required_date}</p>
              <span className="muted">Status: {r.status?.replaceAll('_', ' ')}</span>
            </div>
            <div className="request-actions">
              <Link className="btn outline" to={`/requests/${r.id}`}>View details <ArrowRight size={15} /></Link>
              <button type="button" className="btn outline" onClick={() => setPosterReq(r)}>Poster</button>
              {mine && r.status !== 'cancelled' && <button type="button" className="text-danger" onClick={() => cancel(r.id)}>Cancel</button>}
            </div>
          </article>
        ))}
      </div>
      {!data.length && <Empty text="No blood requests match these filters." />}
      {posterReq && <EmergencyPosterCanvas request={posterReq} onClose={() => setPosterReq(null)} />}
    </main>
  );
}

function CaseRoom({ user, msg }) {
  const { id } = useParams();
  const [r, setR] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [messages, setMessages] = useState({});
  const [draft, setDraft] = useState({});

  async function load() {
    try {
      const a = await api.get(`/requests/${id}/`);
      setR(a.data);
      const c = await api.get('/contacts/');
      const related = (c.data.results || c.data).filter(x => String(x.request) === String(id));
      setContacts(related);
      for (const x of related) {
        if (x.status === 'accepted') {
          const m = await api.get(`/contacts/${x.id}/messages/`);
          setMessages(v => ({ ...v, [x.id]: m.data.results || m.data }));
        }
      }
    } catch {
      msg('Could not load this request.');
    }
  }

  useEffect(() => { load(); }, [id]);

  async function send(cid) {
    if (!draft[cid]?.trim()) { msg('Write a message first.'); return; }
    try {
      await api.post(`/contacts/${cid}/messages/`, { body: draft[cid].trim() });
      setDraft(v => ({ ...v, [cid]: '' }));
      load();
    } catch (e) {
      msg(e.response?.data?.detail || 'Message failed.');
    }
  }

  async function finish() {
    if (!confirm('Mark this donation request as completed?')) return;
    try {
      await api.post(`/requests/${id}/complete/`);
      msg('Request marked completed.');
      load();
    } catch {
      msg('Unable to complete request.');
    }
  }

  if (!r) return <main className="page"><Empty text="Loading request…" /></main>;

  return (
    <main className="page">
      <PageTitle
        eyebrow="REQUEST CASE ROOM"
        title={`${r.blood_group} blood needed`}
        sub={`Request #${String(r.id).padStart(5, '0')} · ${r.hospital}, ${r.district}`}
      />
      <div className="case-grid">
        <div className="panel">
          <div className="panel-head">
            <h2>Patient & Hospital Details</h2>
            <span className={`urgency ${r.level}`}>{r.level}</span>
          </div>
          <p><strong>Patient:</strong> {r.patient_name}</p>
          <p><strong>Blood Group:</strong> {r.blood_group} ({r.units} unit{r.units > 1 ? 's' : ''})</p>
          <p><strong>Hospital:</strong> {r.hospital}</p>
          <p><strong>Address:</strong> {r.hospital_address || `${r.area || ''}, ${r.district}`}</p>
          <p><strong>Needed By:</strong> {r.required_date} {r.required_time || ''}</p>
          <p><strong>Contact:</strong> {r.contact_name} ({r.contact_phone})</p>
          <p><strong>Status:</strong> {r.status?.replaceAll('_', ' ')}</p>
          {r.details && <p><strong>Notes:</strong> {r.details}</p>}
          {user && String(r.requester) === String(user.id) && r.status !== 'completed' && r.status !== 'cancelled' && (
            <button type="button" className="btn" onClick={finish}>
              Mark Request Completed <CheckCircle size={16} />
            </button>
          )}
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>Donor Connections</h2>
            <span className="count">{contacts.length}</span>
          </div>
          {!contacts.length && <p className="muted">No donor contact requests yet.</p>}
          {contacts.map(c => (
            <div className="contact-box" key={c.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong>{c.donor_name || `Donor #${c.donor}`}</strong>
                <span className="status-chip">{c.status}</span>
              </div>
              {c.status === 'accepted' ? (
                <>
                  <div className="msg-list">
                    {(messages[c.id] || []).map(m => (
                      <div className="msg-item" key={m.id}>
                        <b>{m.sender_name || 'User'}:</b> <span>{m.body}</span>
                      </div>
                    ))}
                  </div>
                  <div className="msg-form">
                    <input
                      placeholder="Write a coordination message..."
                      value={draft[c.id] || ''}
                      onChange={e => setDraft(v => ({ ...v, [c.id]: e.target.value }))}
                    />
                    <button type="button" className="btn small" onClick={() => send(c.id)}>Send</button>
                  </div>
                </>
              ) : (
                <p className="muted" style={{ margin: 0 }}>Messaging unlocks once the donor accepts the contact request.</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

function Dashboard({ user, refresh, msg }) {
  const { t } = useLang();
  const [donor, setDonor] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [mine, setMine] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [notes, setNotes] = useState([]);
  const [lastDonation, setLastDonation] = useState('');
  const [savingDonation, setSavingDonation] = useState(false);

  async function load() {
    if (!user) return;
    try {
      await api.post('/contacts/sync/').catch(() => {});
      const [d, c, r, n] = await Promise.all([
        api.get('/donors/me/').catch(() => ({ data: null })),
        api.get('/contacts/'),
        api.get('/requests/?mine=true'),
        api.get('/notifications/')
      ]);
      const donorData = d.data || null;
      const allContacts = c.data.results || c.data;
      setDonor(donorData);
      setLastDonation(donorData?.last_donation || '');
      setContacts(allContacts);
      setMine(r.data.results || r.data);
      setIncoming(
        allContacts.filter(x =>
          x.status === 'pending' &&
          (donorData ? x.donor === donorData.id : x.requester !== user.id)
        )
      );
      setNotes(n.data.results || n.data);
    } catch {}
  }

  useEffect(() => { load(); }, [user]);

  if (!user) return <main className="page"><Empty text="Please sign in to view your dashboard." /><Link className="btn" to="/auth">Sign in</Link></main>;

  async function become() {
    try {
      await api.post('/donors/');
      msg('You are now registered as a donor.');
      load();
    } catch {
      msg('Could not register donor profile.');
    }
  }

  async function availability(v) {
    try {
      await api.post('/donors/availability/', { available: v });
      msg('Availability updated.');
      load();
    } catch {
      msg('Register as a donor first.');
    }
  }

  async function saveLastDonation(e) {
    e.preventDefault();
    setSavingDonation(true);
    try {
      await api.post('/donors/last-donation/', {
        last_donation: lastDonation || null,
      });
      msg('Last donation date updated. 90-day recovery status refreshed.');
      await load();
      if (refresh) await refresh();
    } catch (err) {
      msg(err?.response?.data?.detail || 'Could not update last donation date.');
    } finally {
      setSavingDonation(false);
    }
  }

  async function clearLastDonation() {
    setSavingDonation(true);
    try {
      await api.patch('/donors/me/', { last_donation: null });
      setLastDonation('');
      msg('Last donation date cleared.');
      await load();
      if (refresh) await refresh();
    } catch (err) {
      msg(err?.response?.data?.detail || 'Could not clear last donation date.');
    } finally {
      setSavingDonation(false);
    }
  }

  async function respond(id, status) {
    try {
      await api.post(`/contacts/${id}/respond/`, { status });
      msg(`Contact request ${status}.`);
      load();
    } catch (e) {
      msg(e.response?.data?.detail || 'Could not update request.');
    }
  }

  async function readAll() {
    await api.post('/notifications/read_all/');
    load();
  }

  return (
    <main className="page">
      <PageTitle eyebrow="YOUR PULSELINK" title={`${t('dashHello')} ${user.first_name || 'there'}.`} sub={t('dashSub')} />
      <div className="dashboard-grid">
        <div className="panel profile-panel">
          <div className="avatar large">{user.first_name?.[0] || 'U'}</div>
          <h2>{user.first_name} {user.last_name}</h2>
          <p>{user.email}</p>
          <span className="status-chip">{user.role}</span>
          <div className="profile-info">
            <span>{user.blood_group || 'Blood group not set'}</span>
            <span>{user.district || 'Location not set'}</span>
          </div>
          {donor ? (
            <>
              <div className="status-line">
                <b>Donor availability</b>
                <label className="toggle">
                  <input type="checkbox" checked={donor.available} onChange={e => availability(e.target.checked)} />
                  <span />
                </label>
              </div>
              <AnimatedBloodDropGauge progress={donor.eligible ? 100 : 45} daysRemaining={donor.eligible ? 0 : 45} />
              <p className="muted">{donor.eligible ? 'Eligible now' : 'Recovery until ' + donor.next_eligible}</p>

              <form onSubmit={saveLastDonation} style={{ width: '100%', display: 'grid', gap: 8, marginTop: 10 }}>
                <label className="field" style={{ margin: 0 }}>
                  <span>Last donation date</span>
                  <input
                    type="date"
                    value={lastDonation}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={e => setLastDonation(e.target.value)}
                  />
                </label>
                <div className="inline-actions">
                  <button type="submit" className="btn small" disabled={savingDonation}>
                    {savingDonation ? 'Saving…' : 'Save date'}
                  </button>
                  <button type="button" className="btn outline small" disabled={savingDonation} onClick={clearLastDonation}>
                    Clear
                  </button>
                </div>
              </form>
            </>
          ) : (
            <button type="button" className="btn full" onClick={become}>Become a donor <Heart size={16} /></button>
          )}
          <DonorQRCard user={user} donor={donor} />
        </div>

        <div className="panel">
          <div className="panel-head"><h2>{t('dashMyReq')}</h2><Link to="/requests">View all</Link></div>
          {mine.map(r => (
            <div className="mini-row" key={r.id}>
              <b>{r.blood_group} · {r.patient_name}</b>
              <span>{r.status?.replaceAll('_', ' ')}</span>
              <Link to={`/requests/${r.id}`}>Open</Link>
            </div>
          ))}
          {!mine.length && <Empty text="You have not created a blood request yet." />}
          <Link className="btn outline full" to="/requests">Create a request</Link>
        </div>

        <div className="panel span2">
          <div className="panel-head"><h2>{t('dashIncoming')}</h2><span className="count">{incoming.length}</span></div>
          {incoming.map(c => (
            <div className="mini-row" key={c.id}>
              <div>
                <b>{c.blood_group} · {c.patient_name || 'Blood request'}</b>
                <small>{c.hospital}, {c.district} · Request #{c.request}</small>
                <small>Requested by {c.requester_name || 'a PulseLink user'} · {c.level || 'urgent'}</small>
                <Link to={`/requests/${c.request}`}>View request details</Link>
              </div>
              <div className="inline-actions">
                <button type="button" className="btn small" onClick={() => respond(c.id, 'accepted')}>{t('btnAccept')}</button>
                <button type="button" className="btn outline small" onClick={() => respond(c.id, 'rejected')}>{t('btnReject')}</button>
              </div>
            </div>
          ))}
          {!incoming.length && <Empty text="No pending donor responses." />}
        </div>

        <div className="panel span2">
          <div className="panel-head"><h2>{t('dashAccepted')}</h2><span className="count">{contacts.filter(c => c.status === 'accepted').length}</span></div>
          {contacts.filter(c => c.status === 'accepted').map(c => (
            <div className="mini-row" key={`accepted-${c.id}`}>
              <div>
                <b>{c.blood_group} · {c.patient_name || 'Blood request'}</b>
                <small>{c.hospital}, {c.district}</small>
                <span className="status-chip">Accepted</span>
              </div>
              <Link className="btn outline small" to={`/requests/${c.request}`}>Open case room</Link>
            </div>
          ))}
          {!contacts.some(c => c.status === 'accepted') && <Empty text="No accepted donor connections yet." />}
        </div>

        <div className="panel span2">
          <div className="panel-head"><h2>{t('dashNotes')}</h2><button type="button" className="text-btn" onClick={readAll}>{t('btnMarkRead')}</button></div>
          {notes.slice(0, 8).map(n => (
            <div className={`notification ${n.read ? 'read' : ''}`} key={n.id}>
              <b>{n.title}</b>
              <p>{n.body}</p>
              <small>{new Date(n.created_at).toLocaleString()}</small>
              {n.url && <Link to={n.url}>Open related request</Link>}
            </div>
          ))}
          {!notes.length && <Empty text="You're all caught up." />}
        </div>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </React.StrictMode>
);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}