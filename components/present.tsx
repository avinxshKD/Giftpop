import type { Present } from "@/lib/gift";

const positions: Record<Present, string> = {
  lambo: "0 0", house: "50% 0", cat: "100% 0",
  hawaii: "0 50%", money: "50% 50%", sleep: "100% 50%",
  moon: "0 100%", pizza: "50% 100%", coffee: "100% 100%",
};

export function PresentIcon({ present }: { present: Present }) {
  return <span aria-hidden className={`present ${present}`} style={{ backgroundPosition: positions[present] }}/>;
}
