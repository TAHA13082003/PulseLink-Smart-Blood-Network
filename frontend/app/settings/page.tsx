"use client";
import { useState } from "react";
import Channels from "./Channels";
import { api, values } from "../../lib/api";
export default function Settings() {
  const [msg, setMsg] = useState("");
  const send = (path: string, method = "POST") => (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    api(path, method, values(e.currentTarget)).then(d => setMsg(d.detail || "Saved.")).catch(x => setMsg(x.message));
  };
  return (<><h2>Account settings</h2><p role="status">{msg}</p>
    <form onSubmit={send("me/", "PATCH")}><label>New email<input name="email" type="email" required /></label>
      <label>Current password<input name="password" type="password" required /></label><button>Save email</button></form>
    <h2>Forgot your password?</h2><p>Log out first.</p>
    <form onSubmit={send("password-reset/")}><label>Email<input name="email" type="email" required /></label><button>Send reset code</button></form>
    <form onSubmit={send("password-reset/confirm/")}><label>User ID<input name="uid" required /></label><label>Code<input name="token" required /></label>
      <label>New password<input name="password" type="password" minLength={8} required /></label><button>Change password</button></form>
    <Channels /></>);
}
