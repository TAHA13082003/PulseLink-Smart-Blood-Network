import Link from "next/link";
import "./globals.css";
export const metadata = { title: "PulseLink" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>
    <nav><Link href="/">PulseLink</Link><Link href="/requests">Blood requests</Link><Link href="/donor">Donor profile</Link><Link href="/inbox">Inbox</Link><Link href="/help">Help</Link><Link href="/dashboard">Dashboard</Link><Link href="/settings">Settings</Link><Link href="/donors">Donors</Link><Link href="/manage">Manage (staff)</Link><Link href="/account">Account</Link></nav>
    <main>{children}</main>
    <footer><Link href="/about">About</Link><Link href="/how-it-works">How it works</Link><Link href="/faq">FAQ</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></footer>
  </body></html>);
}
