import { Close } from "@/components/home/close";
import { PageShift } from "@/components/ui/page-shift";
import { Digits } from "@/components/home/digits";
import { Hero } from "@/components/home/hero";
import { Questions } from "@/components/home/questions";
import { Replay } from "@/components/home/replay";
import { Ticker } from "@/components/home/ticker";
import { Rounds } from "@/components/home/rounds";
import { Shelf } from "@/components/home/shelf";
import { Table } from "@/components/home/table";
import { Ways } from "@/components/home/ways";

export default function HomePage() {
  return (
  <PageShift>
    <>
      <Hero />
      <Shelf />
      <Ticker />
      <Replay />
      <Digits />
      <Rounds />
      <Ways />
      <Table />
      <Questions />
      <Close />
    </>
  </PageShift>
  );
}
