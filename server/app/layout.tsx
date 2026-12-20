import type { Metadata } from "next";
import type { ReactNode } from "react";

import { config } from "@/lib/config";

export const metadata: Metadata = {
  title: config.APP_NAME,
  description:
    "Digital platform for football muscle recovery, sports nutrition, performance tracking, readiness scoring, fatigue warnings, and Supplement Intelligence.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: "2rem", lineHeight: 1.5 }}>
        {children}
      </body>
    </html>
  );
}
