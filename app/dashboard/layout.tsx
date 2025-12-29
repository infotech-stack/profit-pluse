// app/dashboard/layout.tsx

import DashboardLayoutWrapper from "../components/dashboard-layout-wrapper";


export default function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardLayoutWrapper>{children}</DashboardLayoutWrapper>;
}