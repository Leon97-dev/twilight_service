import { EpisodeReader } from '@/src/frontend/app/pages/EpisodeReader';

interface PageProps {
  params: Promise<{
    novelId: string;
    episodeNum: string;
  }>;
}

export default async function Page({ params }: PageProps) {
  const resolvedParams = await params;

  return (
    <EpisodeReader
      novelId={resolvedParams.novelId}
      episodeNum={resolvedParams.episodeNum}
    />
  );
}
