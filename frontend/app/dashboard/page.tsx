"use client";
import { useEffect, useState } from "react";
import { api } from "../../lib/api";
export default function Dashboard() {
  const [d, setD] = useState<any>(null);
  const [msg, setMsg] = useState("Loading…");
  useEffect(() => { api("dashboard/").then(x => { setD(x); setMsg(""); }).catch(e => setMsg(e.message)); }, []);
  if (!d) return <p role="status">{msg}</p>;
  return (<><h2>Dashboard</h2><p>Unread notifications: {d.unread}</p>
    <h3>My requests</h3>{d.requests.map((r: any) => <p key={r.status}>{r.status}: {r.total}</p>)}{!d.requests.length && <p>No requests yet.</p>}
    <h3>My donations</h3>{d.donations.map((x: any) => <p key={x.date}>{x.date}</p>)}{!d.donations.length && <p>No donations recorded.</p>}
    {d.admin && <><h3>Admin overview (may include demo data)</h3><p>Donors: {d.admin.donors}, marked available: {d.admin.available}</p>
      <h3>Forecast units, next 30 days</h3>{!d.admin.forecast.enough_history && <p>Not enough history for a reliable estimate.</p>}
      {d.admin.forecast.groups.map((g: any) => <p key={g.blood_group}>{g.blood_group}: {g.forecast_units}{g.possible_shortage && " (possible shortage)"}<br />
        <meter min={0} max={Math.max(1, ...d.admin.forecast.groups.map((x: any) => x.forecast_units))} value={g.forecast_units} /></p>)}</>}</>);
}
