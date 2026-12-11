import type { ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Navbar } from './components/Navbar';
import { HomeCatalog } from './pages/HomeCatalog';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { MovieCommunity } from './pages/MovieCommunity';
import { ThreadDetail } from './pages/ThreadDetail';
import { UserProfile } from './pages/UserProfile';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
            <Routes>
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <HomeCatalog />
                  </ProtectedRoute>
                }
              />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route
                path="/movies/:id"
                element={
                  <ProtectedRoute>
                    <MovieCommunity />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reviews/:id"
                element={
                  <ProtectedRoute>
                    <ThreadDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/users/:id"
                element={
                  <ProtectedRoute>
                    <UserProfile />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <footer className="border-t border-[#23262F] bg-[#0C0D10]">
            <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center gap-3">
              <a
                href="https://www.themoviedb.org/"
                target="_blank"
                rel="noreferrer"
                aria-label="The Movie Database"
              >
                <img
                  src="https://www.themoviedb.org/assets/v4/logos/v2/blue_long_2-9665a76b1ae401a510ec1e0ca40ddcb3b0cfe45f1d51b77a308fea0845885648.svg"
                  alt="The Movie Database"
                  className="w-36 h-auto"
                />
              </a>
              <p className="text-center sm:text-left text-[11px] text-zinc-500">
                This website uses the TMDB API but is not endorsed, certified, or otherwise approved by TMDB.
              </p>
            </div>
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;