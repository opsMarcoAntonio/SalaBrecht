import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Clapperboard, Search, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [quickSearch, setQuickSearch] = useState('');
  const [catalogSearchVisibility, setCatalogSearchVisibility] = useState<{
    target: HTMLElement;
    isAboveViewport: boolean;
  } | null>(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const catalogSearch =
    pathname === '/' ? document.getElementById('catalog-search') : null;
  const showQuickSearch =
    pathname !== '/' ||
    (catalogSearch !== null &&
      catalogSearchVisibility?.target === catalogSearch &&
      catalogSearchVisibility.isAboveViewport);

  useEffect(() => {
    if (pathname !== '/') return;

    const searchBar = document.getElementById('catalog-search');
    if (!searchBar) return;

    const observer = new IntersectionObserver(([entry]) => {
      setCatalogSearchVisibility({
        target: searchBar,
        isAboveViewport:
          !entry.isIntersecting && entry.boundingClientRect.bottom <= 0,
      });
    });

    observer.observe(searchBar);
    return () => observer.disconnect();
  }, [pathname]);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const query = quickSearch.trim();
    navigate(query ? `/?search=${encodeURIComponent(query)}` : '/');
  }

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#23262F] bg-[#0C0D10]/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {/* Identidade Sala Brecht */}
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-8 h-8 rounded bg-rose-600/15 border border-rose-500/40 flex items-center justify-center text-rose-500 group-hover:bg-rose-600 group-hover:text-white transition">
            <Clapperboard className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <span className="font-serif text-xl font-bold tracking-tight text-zinc-100 leading-none">
              Sala Brecht
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 mt-0.5">
              Cineclube & Dialética
            </span>
          </div>
        </Link>

        {/* Barra de Pesquisa Rápida */}
        {showQuickSearch && (
          <form onSubmit={handleSearch} className="hidden sm:flex flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Buscar filmes"
              className="w-full bg-[#14161B] border border-[#23262F] focus:border-rose-500/60 rounded-full pl-9 pr-4 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-500 outline-none transition"
            />
          </form>
        )}

        {/* Navegação e Sessão */}
        <nav className="flex items-center gap-4 text-sm shrink-0">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3 pl-3 border-l border-[#23262F]">
              <Link
                to={`/users/${user.id}`}
                className="flex items-center gap-2 text-zinc-200 hover:text-rose-400 transition"
              >
                <div className="w-7 h-7 rounded-full bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-xs font-semibold text-rose-300">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="hidden md:inline font-medium">{user.name}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="p-1.5 text-zinc-500 hover:text-rose-400 rounded-md hover:bg-zinc-900 transition cursor-pointer"
                title="Encerrar sessão"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 pl-3 border-l border-[#23262F]">
              <Link
                to="/login"
                className="text-zinc-300 hover:text-white font-medium transition"
              >
                Entrar
              </Link>
              <Link
                to="/register"
                className="bg-rose-600 hover:bg-rose-500 text-white font-medium px-3.5 py-1.5 rounded-md transition shadow-sm"
              >
                Participar
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}