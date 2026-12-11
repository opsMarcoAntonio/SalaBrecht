import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Search, ChevronLeft, ChevronRight, Film, X } from 'lucide-react';
import { api } from '../services/api';
import { MovieCard } from '../components/MovieCard';
import type { Movie, PaginatedMovies } from '../types';

export function HomeCatalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentSearch = searchParams.get('search') || '';
  const currentPage = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(currentSearch);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    setSearchInput(currentSearch);
  }, [currentSearch]);

  useEffect(() => {
    let active = true;

    async function fetchMovies() {
      setLoading(true);
      setLoadError('');
      try {
        const response = await api.get<PaginatedMovies>('/movies', {
          params: {
            search: currentSearch || undefined,
            page: currentPage,
            limit: 20,
          },
        });

        if (active) {
          setMovies(response.data.data);
          setTotal(response.data.pagination.total);
          setTotalPages(Math.max(1, response.data.pagination.totalPages));
        }
      } catch (error) {
        console.error('Erro ao carregar catálogo:', error);
        if (active) {
          setLoadError(
            axios.isAxiosError(error) && typeof error.response?.data?.error === 'string'
              ? error.response.data.error
              : 'Não foi possível conectar ao servidor.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchMovies();
    return () => {
      active = false;
    };
  }, [currentSearch, currentPage]);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed) {
      setSearchParams({ search: trimmed, page: '1' });
    } else {
      setSearchParams({});
    }
  }

  function clearSearch() {
    setSearchInput('');
    setSearchParams({});
  }

  function goToPage(newPage: number) {
    const nextParams: Record<string, string> = { page: String(newPage) };
    if (currentSearch) nextParams.search = currentSearch;
    setSearchParams(nextParams);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="space-y-8">
      {/* Cabeçalho Editorial */}
      <section className="bg-[#14161B] border border-[#23262F] rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <span className="font-mono text-xs uppercase tracking-widest text-rose-400">
            Acervo Cinematográfico
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-zinc-100 mt-1.5 leading-tight">
            Onde o filme não termina nos créditos.
          </h1>
          <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
            Escolha uma obra para registrar sua sessão, atribuir sua nota ou
            entrar na sala de discussão dedicada.
          </p>
        </div>

        {/* Barra de Pesquisa Principal */}
        <form
          id="catalog-search"
          onSubmit={handleSearchSubmit}
          className="w-full md:w-80 flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar filme"
              className="w-full bg-[#0C0D10] border border-[#23262F] focus:border-rose-500/70 rounded-lg pl-9 pr-8 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition"
            />
            {searchInput && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                title="Limpar busca"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition cursor-pointer shrink-0"
          >
            Buscar
          </button>
        </form>
      </section>

      {/* Barra de Status dos Resultados */}
      <div className="flex items-center justify-between border-b border-[#23262F] pb-3 text-xs text-zinc-400">
        <div>
          {currentSearch ? (
            <span>
              Resultados para{' '}
              <strong className="text-zinc-100">"{currentSearch}"</strong>
            </span>
          ) : (
            <span>Obras</span>
          )}
        </div>
        <span className="font-mono text-zinc-500">
          {total.toLocaleString('pt-BR')}{' '}
          {total === 1 ? 'filme encontrado' : 'filmes encontrados'}
        </span>
      </div>

      {/* Grade de Pôsteres */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index} className="space-y-2 animate-pulse">
              <div className="aspect-[2/3] w-full rounded-md bg-[#14161B] border border-[#23262F]" />
              <div className="h-4 bg-[#14161B] rounded w-3/4" />
              <div className="h-3 bg-[#14161B] rounded w-1/3" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div className="bg-[#14161B] border border-red-900/60 rounded-xl py-16 px-4 text-center">
          <h2 className="font-serif text-xl text-zinc-200">
            {loadError}
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Verifique a configuração do backend e tente novamente.
          </p>
        </div>
      ) : movies.length === 0 ? (
        <div className="bg-[#14161B] border border-[#23262F] rounded-xl py-16 px-4 text-center">
          <Film className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
          <h2 className="font-serif text-xl text-zinc-200">
            Nenhuma obra encontrada
          </h2>
          <p className="text-sm text-zinc-400 mt-1 max-w-md mx-auto">
            {currentSearch
              ? 'Tente buscar pelo título original em inglês ou verifique a ortografia.'
              : 'O catálogo ainda está vazio. Execute o script de carga do IMDb no backend.'}
          </p>
          {currentSearch && (
            <button
              type="button"
              onClick={clearSearch}
              className="mt-4 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium rounded-lg transition cursor-pointer"
            >
              Ver todo o catálogo
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {movies.map((movie) => (
              <MovieCard key={movie._id} movie={movie} />
            ))}
          </div>

          {/* Paginação */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-6 border-t border-[#23262F]">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14161B] border border-[#23262F] text-sm text-zinc-300 hover:border-zinc-700 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Anterior</span>
              </button>

              <span className="font-mono text-xs text-zinc-400">
                Página <strong className="text-zinc-100">{currentPage}</strong>{' '}
                de <strong className="text-zinc-100">{totalPages}</strong>
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => goToPage(currentPage + 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14161B] border border-[#23262F] text-sm text-zinc-300 hover:border-zinc-700 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
              >
                <span>Próxima</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}