import { redirect } from 'next/navigation';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function ListingDetailAliasPage({ params }: PageProps) {
  const { slug } = await params;
  redirect(`/phong-tro/${slug}`);
}
