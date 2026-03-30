import { ChapterEditor } from '@/src/frontend/app/pages/ChapterEditor';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;

  return <ChapterEditor novelId={id} />;
}
