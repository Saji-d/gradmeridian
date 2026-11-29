import Link from "next/link";
import { notFound } from "next/navigation";
import { Heading } from "@/components/editorial";
import { FullMockAttempt } from "@/features/ielts/full-mock";

type Props = { params: Promise<{ skill: string }> };

const titles = { reading: "Academic Reading mock", listening: "Listening mock" };

export async function generateMetadata({ params }: Props) {
  const { skill } = await params;
  return { title: skill === "reading" || skill === "listening" ? titles[skill] : "Page not found" };
}

export default async function ObjectiveMockPage({ params }: Props) {
  const { skill } = await params;
  if (skill !== "reading" && skill !== "listening") notFound();
  const { mock } = skill === "reading"
    ? await import("@/features/ielts/full-mock-reading")
    : await import("@/features/ielts/full-mock-listening");

  return <>
    <Heading title={titles[skill]} description={`Original, unofficial IELTS Academic practice · ${mock.minutes} minutes · 40 questions`} />
    <p><Link className="standalone" href="/ielts/mock-tests">All mock tests</Link></p>
    <FullMockAttempt mock={mock} />
  </>;
}
