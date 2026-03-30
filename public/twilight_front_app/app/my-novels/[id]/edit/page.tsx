import { EditNovel } from '@/src/frontend/app/pages/EditNovel';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;

  return <EditNovel novelId={id} />;
}
