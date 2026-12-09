"use client";
import { useState } from "react";
import { api, values } from "../../lib/api";
export default function Channels() {
  const [msg, setMsg] = useState("");
  const show = (p: Promise<any>) => p.then(d => setMsg(d.detail)).catch(e => setMsg(e.message));
  const submit = (path: string) => (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); show(api(path, "POST", values(e.currentTarget))); };
  async function enablePush() {
    const { key } = await api("push/");
    if (!key || !("PushManager" in window)) throw new Error("Push is not configured or not supported here.");
    await navigator.serviceWorker.register("/sw.js");
    const reg = await navigator.serviceWorker.ready;
    const bytes = Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
    return api("push/", "POST", sub.toJSON());
  }
  return (<><h2>SMS and push notifications</h2><p role="status">{msg}</p>
    <form onSubmit={submit("sms/")}><label>Mobile number<input name="phone" type="tel" placeholder="+8801XXXXXXXXX" required /></label><button>Send SMS code</button></form>
    <form onSubmit={submit("sms/confirm/")}><label>SMS code<input name="code" inputMode="numeric" maxLength={6} required /></label><button>Verify number</button></form>
    <p className="row"><button onClick={() => show(enablePush())}>Enable push on this browser</button>
      <button onClick={() => show(api("push/", "DELETE"))}>Turn off SMS and push</button></p></>);
}
