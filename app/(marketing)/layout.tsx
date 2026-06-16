import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FlowMail AI — Email at the speed of thought",
  description: "AI-powered priority inbox and calendar for productive teams.",
};

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
