import "@fontsource/dela-gothic-one/latin-400.css";
import "@fontsource-variable/figtree/index.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Footer } from "@/components/ui/footer";
import { Header } from "@/components/ui/header";
import { Progress } from "@/components/ui/progress";
import { BagToast } from "@/components/ui/toast";
import { Palette } from "@/components/ui/palette";
import { Magnetic } from "@/components/ui/magnetic";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: "Brickbat: knock the price down, then buy the game",
    template: "%s | Brickbat",
  },
  description:
    "A video game shop where every price is a wall of bricks. Play a thirty second round, break what you can and pay what is left.",
  openGraph: { type: "website", siteName: "Brickbat", images: [{ url: "/share.jpg", width: 1200, height: 630, alt: "$48 spelled out in red toy bricks." }] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#A9D5F2",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to the content
        </a>
        <Progress />
        <Header />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer />
        <BagToast />
        <Palette />
        <Magnetic />
      </body>
    </html>
  );
}
