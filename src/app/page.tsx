import Link from "next/link";
import ClientPageLayout from "@/components/ClientPageLayout";

export default function Home() {
  return (
    <>
      <ClientPageLayout />
      <noscript>
        <p className="content-page">
          Search needs JavaScript.{" "}
          <Link href="/tools">Browse the complete text index</Link> to read
          every listing without it.
        </p>
      </noscript>
    </>
  );
}
