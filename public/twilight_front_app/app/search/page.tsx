import { Search } from '@/src/frontend/app/pages/Search';

interface PageProps {
  searchParams: Promise<{
    q?: string;
  }>;
}

export default async function Page({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;

  return <Search initialQuery={resolvedSearchParams.q} />;
}
