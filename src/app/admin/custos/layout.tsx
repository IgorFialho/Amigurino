import { PricingTabs } from "@/components/admin/pricing-tabs";

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PricingTabs />
      {children}
    </>
  );
}
