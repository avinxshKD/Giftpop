"use client";

import Link from "next/link";
import { useLanguage } from "@/components/language";

export default function NotFound() {
  const { t } = useLanguage();
  return <section className="not-found">
    <h1>{t.notFound}</h1>
    <p>{t.checkLink}</p>
    <Link className="primary" href="/">{t.make}</Link>
  </section>;
}
