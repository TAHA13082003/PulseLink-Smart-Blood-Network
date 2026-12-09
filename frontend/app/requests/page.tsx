"use client";
import { useEffect, useState } from "react";
import { api, values, GROUPS } from "../../lib/api";
export default function Requests() {
  const [list, setList] = useState<any[]>([]);
  const [group, setGroup] = useState("A+");
  const [msg, setMsg] = useState("");
  const [found, setFound] = useState<{ id: number; donors: any[]; contacts: any[] } | null>(null);
  const fail = (e: Error) => setMsg(e.message);
  const load = () => api("requests/").then(setList).catch(fail);
  useEffect(() => {
    const g = new URLSearchParams(location.search).get("group");
    if (g && GROUPS.includes(g)) setGroup(g);
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    try { await api("requests/", "POST", values(form)); form.reset(); setMsg("Request created."); load(); }
    catch (x) { fail(x as Error); }
  }
  const matches = (id: number) => Promise.all([api(`requests/${id}/matches/`), api(`requests/${id}/contacts/`)])
    .then(([donors, contacts]) => setFound({ id, donors, contacts })).catch(fail);
  const contact = (id: number, donor_id: number) => api(`requests/${id}/contacts/`, "POST", { donor_id })
    .then(() => { setMsg("Contact request sent."); matches(id); }).catch(fail);
  return (<><h2>Request blood</h2>
    <form onSubmit={create}>
      <label>Blood group<select name="blood_group" value={group} onChange={e => setGroup(e.target.value)}>{GROUPS.map(g => <option key={g}>{g}</option>)}</select></label>
      <label>Units<input name="units" type="number" min="1" max="20" required /></label>
      <label>Hospital<input name="hospital" maxLength={200} required /></label>
      <label>Latitude<input name="latitude" type="number" step="any" min="-90" max="90" required /></label>
      <label>Longitude<input name="longitude" type="number" step="any" min="-180" max="180" required /></label>
      <label>Needed by<input name="required_date" type="date" required /></label>
      <button>Create request</button>
    </form>
    <p role="status">{msg}</p>
    {found && <section><h2>Donors for request {found.id}</h2>
      {!found.donors.length && !found.contacts.length && <p>No matching donors within 25 km.</p>}
      <ul>{found.contacts.map(c => <li key={c.donor_id}>Donor {c.donor_id}: {c.status} {c.phone}</li>)}
        {found.donors.filter(d => !found.contacts.some(c => c.donor_id === d.donor_id)).map(d => <li key={d.donor_id}>
          {d.blood_group} donor within {d.within_km} km <button onClick={() => contact(found.id, d.donor_id)}>Ask to donate</button></li>)}</ul></section>}
    <h2>My requests</h2>
    {!list.length && <p>No requests to show.</p>}
    <ul>{list.map(r => <li key={r.id}><a href={`/requests/${r.id}`}>Details</a> {r.blood_group}, {r.units} unit(s), {r.hospital}, {r.status}
      {r.status === "open" && <span className="row"><button onClick={() => matches(r.id)}>Find donors</button>
        <button onClick={() => api(`requests/${r.id}/cancel/`, "POST").then(load).catch(fail)}>Cancel request</button></span>}</li>)}</ul></>);
}
