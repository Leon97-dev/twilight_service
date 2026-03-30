import { NovelList } from '@/src/frontend/app/pages/NovelList';

interface PageProps {
  searchParams: Promise<{
    genre?: string;
    sort?: string;
  }>;
}

export default async function Page({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;

  return (
    <NovelList
      initialGenre={resolvedSearchParams.genre}
      initialSort={resolvedSearchParams.sort}
    />
  );
}
