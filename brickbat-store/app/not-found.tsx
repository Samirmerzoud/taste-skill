import Link from "next/link";
import { PageShift } from "@/components/ui/page-shift";

export default function NotFound() {
  return (
  <PageShift>
    <section style={{ padding: "clamp(3rem, 8vw, 6rem) var(--edge)", maxWidth: "46rem", marginInline: "auto" }}>
      <h1>That page is not here</h1>
      <p>The address may have changed, or the wall may have come down around it.</p>
      <p style={{ display: "flex", gap: "1rem", marginTop: "2rem" }}>
        <Link className="button" href="/">
          Back to the front page
        </Link>
        <Link className="button quiet" href="/games/" transitionTypes={["nav-back"]}>
          See the games
        </Link>
      </p>
    </section>
  </PageShift>
  );
}
