'use client';

import { Link, useNavigate } from '@/src/frontend/lib/router';
import { Search, BookOpen, Menu, User, Sun, Moon } from 'lucide-react';
import { useState, useEffect } from 'react';
import { genres } from '../data/mockData';
import { useTheme } from '../context/ThemeContext';

export function Header() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    setIsLoggedIn(localStorage.getItem('isLoggedIn') === 'true');
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchQuery('');
    }
  };

  const handleUserClick = () => {
    const currentLoginState = localStorage.getItem('isLoggedIn') === 'true';
    setIsLoggedIn(currentLoginState);
    if (currentLoginState) {
      navigate('/profile');
    } else {
      navigate('/login');
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-card border-b border-border backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              <BookOpen className="w-8 h-8 text-accent" />
              <span className="text-xl font-bold text-foreground">Twilight</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6">
              <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors">
                홈
              </Link>
              <div className="relative group">
                <button className="text-muted-foreground hover:text-foreground transition-colors">
                  장르
                </button>
                <div className="absolute left-0 top-full mt-2 w-48 bg-card border border-border rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                  {genres.map((genre) => (
                    <Link
                      key={genre}
                      to={`/novels?genre=${encodeURIComponent(genre)}`}
                      className="block px-4 py-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors first:rounded-t-lg last:rounded-b-lg"
                    >
                      {genre}
                    </Link>
                  ))}
                </div>
              </div>
              <Link to="/novels" className="text-muted-foreground hover:text-foreground transition-colors">
                전체작품
              </Link>
              <Link to="/my-novels" className="text-muted-foreground hover:text-foreground transition-colors">
                내 작품
              </Link>
              <Link to="/favorites" className="text-muted-foreground hover:text-foreground transition-colors">
                선호작
              </Link>
              <Link to="/achievements" className="text-muted-foreground hover:text-foreground transition-colors">
                도전과제
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <form onSubmit={handleSearch} className="hidden md:flex items-center">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="작품 검색..."
                  className="w-64 px-4 py-2 pl-10 bg-input border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              </div>
            </form>

            <button
              onClick={toggleTheme}
              className="p-2 text-muted-foreground hover:text-accent transition-colors rounded-lg hover:bg-muted"
              title={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>

            <button
              onClick={handleUserClick}
              className="p-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <User className="w-6 h-6" />
            </button>

            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-border">
            <nav className="flex flex-col gap-3">
              <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors py-2">
                홈
              </Link>
              <Link to="/novels" className="text-muted-foreground hover:text-foreground transition-colors py-2">
                전체작품
              </Link>
              <Link to="/my-novels" className="text-muted-foreground hover:text-foreground transition-colors py-2">
                내 작품
              </Link>
              <Link to="/favorites" className="text-muted-foreground hover:text-foreground transition-colors py-2">
                선호작
              </Link>
              <Link to="/achievements" className="text-muted-foreground hover:text-foreground transition-colors py-2">
                도전과제
              </Link>
              <div className="border-t border-border my-2"></div>
              <div className="text-sm text-muted-foreground font-semibold mb-2">장르</div>
              {genres.map((genre) => (
                <Link
                  key={genre}
                  to={`/novels?genre=${encodeURIComponent(genre)}`}
                  className="text-muted-foreground hover:text-foreground transition-colors py-2 pl-4"
                >
                  {genre}
                </Link>
              ))}
            </nav>

            <form onSubmit={handleSearch} className="mt-4">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="작품 검색..."
                  className="w-full px-4 py-2 pl-10 bg-input border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              </div>
            </form>
          </div>
        )}
      </div>
    </header>
  );
}
