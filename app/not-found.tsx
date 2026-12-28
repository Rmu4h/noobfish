import Link from "next/link";
import { FishSays } from "@/components/fish";
import { Card, Page } from "@/components/layout";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <Page>
      <Card>
        <FishSays mood="oops" size={110}>
          <h1 className="mb-1 text-2xl leading-tight">Nothing swims here</h1>
          <p>This page doesn’t exist.</p>
        </FishSays>
        <Link href="/" className={buttonVariants({ variant: "cta", size: "lg" })}>Review a game</Link>
      </Card>
    </Page>
  );
}
