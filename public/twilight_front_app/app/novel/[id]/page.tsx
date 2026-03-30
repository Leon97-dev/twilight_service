import { NovelDetail } from '@/src/frontend/app/pages/NovelDetail';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function Page({ params }: PageProps) {
  const resolvedParams = await params;

  return <NovelDetail id={resolvedParams.id} />;
}
