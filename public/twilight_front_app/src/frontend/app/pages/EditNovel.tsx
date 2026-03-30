'use client';

import { NovelEditor } from './NovelEditor';

interface EditNovelProps {
  novelId: string;
}

export function EditNovel({ novelId }: EditNovelProps) {
  return <NovelEditor mode="edit" novelId={novelId} />;
}
