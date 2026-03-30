'use client';

import { Link } from '@/src/frontend/lib/router';
import { Eye, Heart } from 'lucide-react';
import type { PublicNovel } from '@/src/frontend/lib/api';
import { getNovelCoverSrc } from '@/src/frontend/lib/cover';

interface NovelCardProps {
  novel: PublicNovel;
  rank?: number;
}

export function NovelCard({ novel, rank }: NovelCardProps) {
  return (
    <Link to={`/novel/${novel.id}`} className="group">
      <div className="relative">
        {rank && (
          <div className="absolute -left-2 -top-2 z-10 w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
            <span className="text-white font-bold text-sm">{rank}</span>
          </div>
        )}
        
        <div className="relative overflow-hidden rounded-lg bg-muted">
          <img
            src={getNovelCoverSrc(novel.title, novel.cover)}
            alt={novel.title}
            className="w-full aspect-[3/4] object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          {novel.status === 'completed' && (
            <div className="absolute top-2 right-2 px-2 py-1 bg-green-500 text-white text-xs font-semibold rounded">
              완결
            </div>
          )}
        </div>

        <div className="mt-3">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs px-2 py-0.5 bg-primary/20 text-primary rounded border border-primary/30">
              {novel.genre}
            </span>
          </div>
          
          <h3 className="text-foreground font-semibold line-clamp-1 group-hover:text-primary transition-colors">
            {novel.title}
          </h3>
          
          <p className="text-sm text-muted-foreground mt-1">{novel.author}</p>
          
          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {novel.views >= 1000000
                ? `${(novel.views / 1000000).toFixed(1)}M`
                : `${(novel.views / 1000).toFixed(0)}K`}
            </span>
            <span className="flex items-center gap-1">
              <Heart className="w-3 h-3" />
              {novel.likes >= 1000
                ? `${(novel.likes / 1000).toFixed(1)}K`
                : novel.likes}
            </span>
            <span>EP.{novel.episodes}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
