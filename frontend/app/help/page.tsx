"use client";
import { useState } from "react";
import { api, values } from "../../lib/api";
export default function Help() {
  const [reply, setReply] = useState("");
  return (<><h2>Help / সহায়তা</h2><p>General information, not medical advice. In an emergency call 999 (Bangladesh).</p>
    <form onSubmit={e => { e.preventDefault(); api("assistant/", "POST", values(e.currentTarget)).then(d => setReply(d.reply)).catch(x => setReply(x.message)); }}>
      <label>Ask in English or বাংলা<input name="message" maxLength={500} required /></label><button>Ask</button></form>
    <p role="status">{reply}</p></>);
}
