const PAGES: Record<string, [string, string[]]> = {
  about: ["About PulseLink", ["PulseLink helps people who need blood reach verified, available donors.", "Create a request, ask a matching donor, and the donor decides whether to share a phone number."]],
  "how-it-works": ["How it works", ["Create an account. Donors fill in a profile and wait for staff verification.", "Requesters create a blood request, find matches and ask a donor.", "The donor accepts or declines in the Inbox."]],
  faq: ["FAQ", ["Is my number public? No. It is shown to a requester only after you accept.", "Does a match mean a transfusion is safe? No. Healthcare professionals must test and decide."]],
  privacy: ["Privacy (draft, needs legal review)", ["We store your account details, blood group, location, donation records and any phone number you share, plus your SMS number and browser push details if you turn them on.", "Matches hide names and coordinates. Your phone number is shown to a requester only after you accept.", "Staff with admin access can view stored records."]],
  terms: ["Terms (draft, needs legal review)", ["PulseLink does not provide medical advice or guarantee that a donor will be found.", "Do not post false requests. Qualified healthcare professionals decide on every transfusion."]],
};
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(PAGES).map(slug => ({ slug }));
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const [title, text] = PAGES[(await params).slug];
  return (<><h2>{title}</h2>{text.map(t => <p key={t}>{t}</p>)}</>);
}
