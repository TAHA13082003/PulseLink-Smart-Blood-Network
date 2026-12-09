"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "../../../lib/api";
export default function Detail() {
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<any>(null);
  const [msg, setMsg] = useState("Loading…");
  useEffect(() => {
    Promise.all([api(`requests/${id}/`), api(`requests/${id}/history/`)])
      .then(([r, h]) => { setD({ r, h }); setMsg(""); }).catch(e => setMsg(e.message));
  }, [id]);
  if (!d) return <p role="status">{msg}</p>;
  return (<><h2>Request {d.r.id}: {d.r.status}</h2>
    <p>{d.r.blood_group}, {d.r.units} unit(s) at {d.r.hospital}, needed by {d.r.required_date}</p>
    <h3>History</h3><ul>{d.h.map((e: any, i: number) => <li key={i}>{new Date(e.created).toLocaleString()}: {e.action}</li>)}</ul></>);
}
