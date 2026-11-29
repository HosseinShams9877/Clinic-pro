import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PanelQueryProvider } from "@/components/panel/PanelQueryProvider";
import "@/styles/panels/index.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false, noarchive: true },
  alternates: null,
  description: null,
  openGraph: null,
};

export default function PanelLayout({ children }: { children: ReactNode }) {
  return <PanelQueryProvider>{children}</PanelQueryProvider>;
}
