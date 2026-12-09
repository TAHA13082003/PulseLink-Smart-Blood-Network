"use client";
import { useEffect, useState } from "react";
import { api, values, GROUPS } from "../../lib/api";
export default function Donor() {
  const [d, setD] = useState<any>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { api("donor/").then(setD).catch(e => setMsg(e.message.startsWith("No Donor") ? "No profile yet. Fill in the form to create one." : e.message)); }, []);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = values(e.currentTarget);
    try { setD(await api("donor/", "PUT", { ...v, available: v.available === "on" })); setMsg("Profile saved."); }
    catch (x) { setMsg((x as Error).message); }
  }
  return (<><h2>Donor profile</h2>
    {d && <p>{d.verified ? "Verified" : "Waiting for verification"}. {d.eligible ? "Donation interval met." : "Within the donation interval."}</p>}
    <form onSubmit={save} key={d?.id ?? "new"}>
      <label>Blood group<select name="blood_group" defaultValue={d?.blood_group}>{GROUPS.map(g => <option key={g}>{g}</option>)}</select></label>
      <label>Latitude (approximate)<input name="latitude" type="number" step="0.01" min="-90" max="90" defaultValue={d?.latitude} required /></label>
      <label>Longitude (approximate)<input name="longitude" type="number" step="0.01" min="-180" max="180" defaultValue={d?.longitude} required /></label>
      <label className="row"><input name="available" type="checkbox" defaultChecked={d?.available ?? true} />Available to donate</label>
      <button>Save profile</button>
    </form><p role="status">{msg}</p></>);
}
