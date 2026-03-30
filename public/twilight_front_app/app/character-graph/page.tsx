import { CharacterGraph } from '@/src/frontend/app/pages/CharacterGraph';

interface PageProps {
  searchParams: Promise<{
    novelId?: string;
  }>;
}

export default async function Page({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;

  return <CharacterGraph novelId={resolvedSearchParams.novelId} />;
}
