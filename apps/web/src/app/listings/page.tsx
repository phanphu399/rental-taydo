import { redirect } from 'next/navigation';

interface PageProps {
  searchParams: Promise<Record<string, string | undefined>>;
}

export default async function ListingsAliasPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (v) params.set(k, v);
  }
  const qs = params.toString();
  redirect(`/phong-tro${qs ? `?${qs}` : ''}`);
}
