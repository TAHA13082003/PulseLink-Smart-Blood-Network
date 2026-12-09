"use client";
import { useEffect, useState } from "react";
import { api, values } from "../../lib/api";
export default function Manage() {
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const fail = (e: Error) => setMsg(e.message);
  const [o, setO] = useState<any>(null);
  const load = () => Promise.all([api("admin/donors/"), api("admin/overview/")]).then(([d, x]) => { setRows(d); setO(x); }).catch(fail);
  function record(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = values(e.currentTarget);
    api("donations/", "POST", { donor: v.donor, date: v.date, request: v.request || null })
      .then(() => { setMsg("Donation recorded."); load(); }).catch(fail);
  }
  // Load once on first render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);
  return (<><h2>Staff management</h2><p role="status">{msg}</p>
    <ul>{rows.map(d => <li key={d.id}>{d.username}, {d.blood_group}, {d.verified ? "verified" : "not verified"}{" "}
      <button onClick={() => api(`admin/donors/${d.id}/verify/`, "POST", { verified: !d.verified }).then(load).catch(fail)}>{d.verified ? "Remove verification" : "Verify"}</button></li>)}</ul>
    {o && <><button onClick={async () => {
        const res = await fetch("/api/admin/report/", { headers: { Authorization: `Bearer ${sessionStorage.getItem("token")}` } });
        if (!res.ok) return setMsg("Download failed. Reload and try again.");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(await res.blob()); a.download = "requests.csv"; a.click();
      }}>Download requests CSV</button>
      <h2>Accounts</h2><ul>{o.users.filter((u: any) => !u.is_staff).map((u: any) => <li key={u.id}>{u.username}{" "}
        <button onClick={() => api(`admin/users/${u.id}/active/`, "POST", { active: !u.is_active }).then(load).catch(fail)}>{u.is_active ? "Deactivate" : "Activate"}</button></li>)}</ul>
      <h2>Record a donation</h2>
      <form onSubmit={record}><label>Donor<select name="donor">{rows.map(d => <option key={d.id} value={d.id}>{d.username} ({d.blood_group})</option>)}</select></label>
        <label>Request number (optional)<input name="request" type="number" min="1" /></label>
        <label>Date<input name="date" type="date" required /></label><button>Record donation</button></form>
      {(["requests", "donations", "users", "events"] as const).map(k => <details key={k}><summary>{k} (latest {o[k].length})</summary>
        <div style={{ overflowX: "auto" }}><table cellPadding={4}><thead><tr>{Object.keys(o[k][0] || {}).map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{o[k].map((r: any, i: number) => <tr key={i}>{Object.values(r).map((c, j) => <td key={j}>{String(c ?? "")}</td>)}</tr>)}</tbody></table></div></details>)}</>}</>);
}
