import { Maker } from "@/components/maker";
import { handle, validName } from "@/lib/gift";
import { inboxKey } from "@/lib/inbox";
import { hasInbox } from "@/lib/store";
import "./collection.css";

export default async function Home({ searchParams }: { searchParams: Promise<{ to?: string; private?: string }> }) {
  const [params, enrolled] = await Promise.all([searchParams, inboxKey().then(hasInbox)]);
  const name = typeof params.to === "string" ? handle(params.to) : "";
  const recipient = validName(name) ? name : "";
  const privately = !!recipient && params.private === "1";
  return <Maker key={`${recipient}:${privately}`} recipient={recipient} privately={privately} hasInbox={enrolled}/>;
}
