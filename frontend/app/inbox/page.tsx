"use client";
import { useEffect, useState } from "react";
import { api, values } from "../../lib/api";
export default function Inbox() {
  const [data, setData] = useState<any>({ invitations: [], notifications: [] });
  const [msg, setMsg] = useState("");
  const fail = (e: Error) => setMsg(e.message);
  const load = () => api("inbox/").then(setData).catch(fail);
  // Load once on first render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);
  const respond = (id: number, accept: boolean, phone = "") =>
    api(`invitations/${id}/respond/`, "POST", { accept, phone }).then(() => { setMsg("Response saved."); load(); }).catch(fail);
  return (<><h2>Donation requests for you</h2><p role="status">{msg}</p>
    {!data.invitations.length && <p>No donation requests.</p>}
    <ul>{data.invitations.map((i: any) => <li key={i.id}>{i.blood_group} at {i.hospital}, needed by {i.required_date} ({i.status})
      {i.status === "pending" && <form onSubmit={e => { e.preventDefault(); respond(i.id, true, values(e.currentTarget).phone); }}>
        <label>Phone number to share with the requester<input name="phone" type="tel" pattern="\+?[0-9]{7,15}" required /></label>
        <button>Accept and share number</button></form>}
      {i.status !== "declined" && <button onClick={() => respond(i.id, false)}>{i.status === "accepted" ? "Withdraw" : "Decline"}</button>}</li>)}</ul>
    <h2>Notifications</h2>
    <button onClick={() => api("inbox/", "POST").then(load).catch(fail)}>Mark all as read</button>
    <ul>{data.notifications.map((n: any) => <li key={n.id}>{n.read ? n.text : <strong>{n.text}</strong>}</li>)}</ul></>);
}
