'use client';

import { Link } from '@/src/frontend/lib/router';
import { Search as SearchIcon } from 'lucide-react';
import { useState, useEffect } from 'react';
import { novels } from '../data/mockData';
import { NovelCard } from '../components/NovelCard';

interface SearchProps {
  initialQuery?: string;
}

export function Search({ initialQuery = '' }: SearchProps) {
  const query = initialQuery;
  const [searchResults, setSearchResults] = useState(novels);

  useEffect(() => {
    if (query) {
      const results = novels.filter(
        (novel) =>
          novel.title.toLowerCase().includes(query.toLowerCase()) ||
          novel.author.toLowerCase().includes(query.toLowerCase()) ||
          novel.description.toLowerCase().includes(query.toLowerCase()) ||
          novel.tags.some((tag) => tag.toLowerCase().includes(query.toLowerCase()))
      );
      setSearchResults(results);
    } else {
      setSearchResults(novels);
    }
  }, [query]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <SearchIcon className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold text-foreground">검색 결과</h1>
        </div>
        {query && (
          <p className="text-muted-foreground">
            "<span className="text-foreground font-semibold">{query}</span>"에 대한 검색 결과{' '}
            <span className="text-primary">{searchResults.length}개</span>
          </p>
        )}
      </div>

      {searchResults.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {searchResults.map((novel) => (
            <NovelCard key={novel.id} novel={novel} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20">
          <SearchIcon className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground text-lg mb-2">검색 결과가 없습니다.</p>
          <p className="text-muted-foreground/70">다른 검색어로 다시 시도해보세요.</p>
          <Link
            to="/novels"
            className="inline-block mt-6 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-colors shadow-lg shadow-primary/30"
          >
            전체 작품 보기
          </Link>
        </div>
      )}
    </div>
  );
}
