"use client";
import { useState } from "react";
import { api, logout, values } from "../../lib/api";
export default function Account() {
  const [msg, setMsg] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const register = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "register";
    const v = values(e.currentTarget);
    try {
      if (register) await api("register/", "POST", v);
      const t = await api("login/", "POST", v);
      sessionStorage.setItem("token", t.access);
      sessionStorage.setItem("refresh", t.refresh);
      setMsg("You are logged in.");
    } catch (x) { setMsg((x as Error).message); }
  }
  return (<><h2>Log in or create an account</h2>
    <form onSubmit={submit}>
      <label>Username<input name="username" required /></label>
      <label>Password<input name="password" type="password" minLength={8} required /></label>
      <div className="row"><button value="login">Log in</button><button value="register">Create account</button>
        <button type="button" onClick={() => { logout(); setMsg("You are logged out."); }}>Log out</button></div>
    </form><p role="status">{msg}</p></>);
}
