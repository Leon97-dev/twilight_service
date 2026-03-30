import { ChapterEditor } from '@/src/frontend/app/pages/ChapterEditor';

interface PageProps {
  params: Promise<{
    id: string;
    chapterId: string;
  }>;
}

export default async function Page({ params }: PageProps) {
  const { id, chapterId } = await params;

  return <ChapterEditor novelId={id} chapterId={chapterId} />;
}
