"use client";
import { useEffect, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { api } from "../lib/api";
export default function Scroll() {
  const [n, setN] = useState<any>(null);
  useEffect(() => { api("impact/").then(setN).catch(() => {}); }, []);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.to(".drop", { y: -60, scale: 0.7, scrollTrigger: { start: 0, end: 300, scrub: true } });
      gsap.fromTo(".ekg path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 2 });
      gsap.to(".traveller", { motionPath: { path: "#route", align: "#route", alignOrigin: [0.5, 0.5] },
        scrollTrigger: { trigger: ".connect", start: "top 85%", end: "top 30%", scrub: true } });
    });
    return () => mm.revert();
  }, []);
  return (<><svg className="ekg" viewBox="0 0 300 60" width="100%" aria-hidden>
    <path d="M0 30H100l12-20 18 40 15-30 10 10H300" pathLength={1} strokeDasharray={1} fill="none" stroke="#c4132f" strokeWidth={2} /></svg>
    {n && <p>Counts from this installation (may include demo data): {n.verified_donors} verified donors, {n.requests} requests, {n.donations} donations.</p>}
    <svg className="connect" viewBox="0 0 300 100" width="100%" role="img" aria-label="A request connecting to a donor">
      <path id="route" d="M40 55C100 0 200 100 260 45" fill="none" stroke="#e7a6b0" strokeDasharray="5" />
      <circle className="traveller" cx="40" cy="55" r="7" fill="#c4132f" />
      <text x="10" y="85">Request</text><text x="240" y="85">Donor</text></svg></>);
}
