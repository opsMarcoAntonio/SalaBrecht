import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Pencil,
  Film,
  Plus,
  X,
  Search,
  Check,
  Eye,
  MessageSquare,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { MovieCard } from '../components/MovieCard';
import { ReviewTopicCard } from '../components/ReviewTopicCard';
import type { Movie, PaginatedMovies, Review, User } from '../types';

interface ProfileResponse {
  user: User & { favorites: Movie[] };
  watchedMovies: Array<{
    _id: string;
    watchedAt: string;
    movieId: Movie;
  }>;
  reviews: Review[];
}

export function UserProfile() {
  const { id } = useParams<{ id: string }>();
  const { user: loggedUser, updateUserState } = useAuth();

  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Modo de edição do próprio perfil
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editFavorites, setEditFavorites] = useState<Movie[]>([]);
  const [saving, setSaving] = useState(false);

  // Busca de filmes para adicionar ao Top 4
  const [favSearch, setFavSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Movie[]>([]);

  const isOwnProfile = Boolean(loggedUser) && loggedUser?.id === id;

  const loadProfile = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get<ProfileResponse>(`/users/${id}`);
      setProfile(res.data);
      setEditName(res.data.user.name);
      setEditBio(res.data.user.bio || '');
      setEditFavorites(res.data.user.favorites || []);
    } catch (error) {
      console.error('Erro ao carregar perfil:', error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // Busca rápida de filmes ao editar Top 4 favoritos
  useEffect(() => {
    if (!isEditing || !favSearch.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await api.get<PaginatedMovies>('/movies', {
          params: { search: favSearch.trim(), limit: 5 },
        });
        setSearchResults(res.data.data);
      } catch (error) {
        console.error('Erro ao buscar filmes:', error);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [favSearch, isEditing]);

  function handleAddFavorite(movie: Movie) {
    if (editFavorites.length >= 4) return;
    if (editFavorites.some((fav) => fav._id === movie._id)) return;
    setEditFavorites([...editFavorites, movie]);
    setFavSearch('');
    setSearchResults([]);
  }

  function handleRemoveFavorite(movieId: string) {
    setEditFavorites(editFavorites.filter((fav) => fav._id !== movieId));
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!editName.trim()) return;
    setSaving(true);
    try {
      const res = await api.put<User & { favorites: Movie[] }>('/users/me', {
        name: editName.trim(),
        bio: editBio,
        favorites: editFavorites.map((m) => m._id),
      });

      updateUserState(res.data);
      setIsEditing(false);
      await loadProfile();
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 bg-[#14161B] border border-[#23262F] rounded-xl" />
        <div className="h-64 bg-[#14161B] border border-[#23262F] rounded-xl" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="bg-[#14161B] border border-[#23262F] rounded-xl p-12 text-center">
        <h1 className="font-serif text-2xl text-zinc-100">
          Usuário não encontrado
        </h1>
      </div>
    );
  }

  const { user, watchedMovies, reviews } = profile;

  return (
    <div className="space-y-8">
      {/* Cabeçalho do Perfil */}
      <section className="bg-[#14161B] border border-[#23262F] rounded-xl p-6 sm:p-8">
        {isEditing ? (
          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="flex items-center justify-between border-b border-[#23262F] pb-3">
              <h2 className="font-serif text-xl font-bold text-zinc-100">
                Editar Perfil & Curadoria
              </h2>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                Cancelar
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-1.5">
                  Nome
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-[#0C0D10] border border-[#23262F] focus:border-rose-500/70 rounded-lg px-3.5 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-1.5">
                  Bio / Manifesto cinéfilo
                </label>
                <input
                  type="text"
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Diretores favoritos, movimentos ou interesses..."
                  className="w-full bg-[#0C0D10] border border-[#23262F] focus:border-rose-500/70 rounded-lg px-3.5 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>
            </div>

            {/* Seleção dos Top 4 Favoritos */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Filmes Favoritos ({editFavorites.length}/4)
                </label>
              </div>

              {/* Slots atuais */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {editFavorites.map((fav) => (
                  <div
                    key={fav._id}
                    className="relative bg-[#0C0D10] border border-[#23262F] rounded-lg p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-zinc-200 truncate">
                        {fav.title}
                      </p>
                      <p className="font-mono text-[11px] text-zinc-500">
                        {fav.releaseYear}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFavorite(fav._id)}
                      className="text-zinc-500 hover:text-red-400 shrink-0 cursor-pointer"
                      title="Remover dos favoritos"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Busca para adicionar até 4 */}
              {editFavorites.length < 4 && (
                <div className="relative max-w-md">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={favSearch}
                    onChange={(e) => setFavSearch(e.target.value)}
                    placeholder="Buscar filme para adicionar aos favoritos..."
                    className="w-full bg-[#0C0D10] border border-[#23262F] focus:border-rose-500/70 rounded-lg pl-9 pr-3 py-2 text-xs text-zinc-100 outline-none"
                  />

                  {searchResults.length > 0 && (
                    <div className="absolute z-20 mt-1 w-full bg-[#14161B] border border-[#23262F] rounded-lg shadow-xl overflow-hidden">
                      {searchResults.map((item) => {
                        const alreadyAdded = editFavorites.some(
                          (f) => f._id === item._id
                        );
                        return (
                          <button
                            key={item._id}
                            type="button"
                            disabled={alreadyAdded}
                            onClick={() => handleAddFavorite(item)}
                            className="w-full px-3.5 py-2 text-left text-xs hover:bg-zinc-800/80 flex items-center justify-between disabled:opacity-40 cursor-pointer"
                          >
                            <span className="text-zinc-200 truncate">
                              {item.title}{' '}
                              <span className="text-zinc-500 font-mono">
                                ({item.releaseYear})
                              </span>
                            </span>
                            {alreadyAdded ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Plus className="w-3.5 h-3.5 text-rose-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg transition cursor-pointer"
              >
                {saving ? 'Salvando...' : 'Salvar Perfil'}
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-full bg-rose-600/20 border border-rose-500/40 flex items-center justify-center font-serif text-2xl font-bold text-rose-300 shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-100">
                  {user.name}
                </h1>
                <p className="text-sm text-zinc-400 mt-1 max-w-xl">
                  {user.bio || 'Espectador da Sala Brecht.'}
                </p>

                <div className="flex items-center gap-5 mt-3 text-xs font-mono text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-emerald-400" />
                    <strong className="text-zinc-200">
                      {watchedMovies.length}
                    </strong>{' '}
                    assistidos
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-rose-400" />
                    <strong className="text-zinc-200">{reviews.length}</strong>{' '}
                    críticas
                  </span>
                </div>
              </div>
            </div>

            {isOwnProfile && (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0C0D10] border border-[#23262F] hover:border-zinc-700 text-xs font-medium text-zinc-200 transition cursor-pointer self-start"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Editar perfil</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Vitrine Top 4 Favoritos estilo Letterboxd */}
      <section className="space-y-4">
        <div className="border-b border-[#23262F] pb-2">
          <h2 className="font-serif text-xl font-bold text-zinc-100">
            Filmes Favoritos
          </h2>
        </div>

        {user.favorites && user.favorites.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {user.favorites.map((movie) => (
              <MovieCard key={movie._id} movie={movie} />
            ))}
          </div>
        ) : (
          <div className="bg-[#14161B] border border-[#23262F] rounded-xl py-10 text-center text-xs text-zinc-500">
            Nenhum filme selecionado na vitrine de favoritos (máximo de 4 obras).
          </div>
        )}
      </section>

      {/* Diário de Filmes Assistidos */}
      <section className="space-y-4">
        <div className="border-b border-[#23262F] pb-2 flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-zinc-100">
            Diário de Sessões Assistidas
          </h2>
          <span className="font-mono text-xs text-zinc-500">
            {watchedMovies.length} registros
          </span>
        </div>

        {watchedMovies.length === 0 ? (
          <div className="bg-[#14161B] border border-[#23262F] rounded-xl py-10 text-center text-xs text-zinc-500">
            <Film className="w-6 h-6 mx-auto mb-2 text-zinc-600" />
            Nenhum filme registrado como assistido até o momento.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
            {watchedMovies.map(
              (entry) =>
                entry.movieId && (
                  <MovieCard key={entry._id} movie={entry.movieId} />
                )
            )}
          </div>
        )}
      </section>

      {/* Críticas e Tópicos Publicados */}
      <section className="space-y-4">
        <div className="border-b border-[#23262F] pb-2">
          <h2 className="font-serif text-xl font-bold text-zinc-100">
            Críticas & Tópicos Iniciados
          </h2>
        </div>

        {reviews.length === 0 ? (
          <div className="bg-[#14161B] border border-[#23262F] rounded-xl py-10 text-center text-xs text-zinc-500">
            Nenhuma crítica publicada ainda.
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <ReviewTopicCard
                key={review._id}
                review={review}
                showMovieBadge
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}