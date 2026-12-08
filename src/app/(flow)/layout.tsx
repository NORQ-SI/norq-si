import { FlowHeader } from "@/components/site/flow-header";

export default function FlowLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <FlowHeader />
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
    </>
  );
}
