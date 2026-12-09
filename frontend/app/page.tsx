import Drop from "./Drop";
import Scroll from "./Scroll";
import Link from "next/link";
import { GROUPS } from "../lib/api";
export default function Home() {
  return (<>
    <Drop />
    <h1>Every Drop Saves a Life</h1>
    <p>PulseLink helps match blood requests with verified, available donors nearby.</p>
    <p className="row"><Link className="button" href="/donor">Become a donor</Link><Link href="/requests">Find blood</Link></p>
    <Scroll />
    <h2>Which blood group do you need?</h2>
    <p className="row">{GROUPS.map(g => <Link className="button" key={g} href={`/donors?group=${encodeURIComponent(g)}`}>{g}</Link>)}</p>
    <section style={{ textAlign: "center" }}>
      <div className="heart" aria-hidden>{Array.from({ length: 16 }, (_, i) => { const t = i * Math.PI / 8;
        return <i key={i} style={{ left: `${(50 + 2.7 * 16 * Math.sin(t) ** 3).toFixed(2)}%`, top: `${(45 - 2.7 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))).toFixed(2)}%` }} />; })}</div>
      <h2>Be Someone’s Lifeline ❤️</h2><Link className="button" href="/donor">Register as donor</Link></section>
    <p>In an emergency, contact a hospital or local emergency services immediately.</p>
  </>);
}
