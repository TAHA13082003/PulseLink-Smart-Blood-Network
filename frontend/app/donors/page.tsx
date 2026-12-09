"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, GROUPS } from "../../lib/api";
export default function Donors() {
  const [rows, setRows] = useState<any[]>([]);
  const [group, setGroup] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => {
    setGroup(new URLSearchParams(location.search).get("group") || "");
    api("availability/").then(setRows).catch(e => setMsg(e.message));
  }, []);
  return (<><h2>Donor availability</h2><p>Counts of the exact blood group, not nearby or compatible matches.</p>
    <label>Blood group<select value={group} onChange={e => setGroup(e.target.value)}><option value="">All</option>{GROUPS.map(g => <option key={g}>{g}</option>)}</select></label>
    <p role="status">{msg}</p>
    <ul>{rows.filter(r => !group || r.blood_group === group).map(r => <li key={r.blood_group}>{r.blood_group}: {r.donors} available donor(s)</li>)}</ul>
    <Link href="/requests">Create a request to find compatible donors nearby</Link></>);
}
