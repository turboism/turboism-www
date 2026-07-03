import { notFound } from "next/navigation";
import { source } from "@/lib/source";

export default async function DocsPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const page = source.getPage(slug ?? []);

  if (!page) {
    notFound();
  }

  const MDX = page.data.body;

  return (
    <article className="prose prose-zinc dark:prose-invert max-w-none">
      <h1>{page.data.title}</h1>
      <MDX />
    </article>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const page = source.getPage(slug ?? []);

  return {
    title: page?.data.title,
    description: page?.data.description,
  };
}
