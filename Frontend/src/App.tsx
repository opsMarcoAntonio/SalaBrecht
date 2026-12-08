import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Navbar } from './components/Navbar';
import { HomeCatalog } from './pages/HomeCatalog';
import { Login } from './pages/Login';
import { Register } from './pages/Register';

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="py-12 text-center">
      <h1 className="font-serif text-2xl font-bold text-zinc-100">{title}</h1>
      <p className="text-zinc-400 mt-2">
        Tela pronta para receber os componentes deste módulo.
      </p>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
            <Routes>
              <Route path="/" element={<HomeCatalog />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route
                path="/movies/:id"
                element={<PlaceholderPage title="Comunidade do Filme" />}
              />
              <Route
                path="/reviews/:id"
                element={<PlaceholderPage title="Discussão (Thread)" />}
              />
              <Route
                path="/users/:id"
                element={<PlaceholderPage title="Perfil do Usuário" />}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;