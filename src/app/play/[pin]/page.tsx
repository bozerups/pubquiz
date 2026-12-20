import { Suspense } from "react";
import { PlayApp } from "@/components/PlayApp";

export function generateStaticParams() {
  return [{ pin: "000000" }];
}

async function PlayLoader({ params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params;
  return <PlayApp key={pin} pin={pin} />;
}

export default function PlayPinPage({
  params,
}: {
  params: Promise<{ pin: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-full flex-1 items-center justify-center text-2xl font-black">
          Laden...
        </main>
      }
    >
      <PlayLoader params={params} />
    </Suspense>
  );
}
