import type { ReactNode } from "react";
import WorkImageViewer from "../../../src/components/WorkImageViewer" with {
  island: "load",
};

export default function WorksLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <WorkImageViewer />
    </>
  );
}
