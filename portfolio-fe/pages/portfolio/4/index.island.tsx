import WorkImageViewer from "../../../src/components/WorkImageViewer" with {
  island: "load",
};
import WorkPage from "../../../src/components/WorkPage";

export default function Page() {
  return (
    <>
      <WorkPage id="4" />
      <WorkImageViewer />
    </>
  );
}
