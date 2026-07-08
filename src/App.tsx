import { HashRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './state/auth';
import { StoreProvider, useStore } from './state/store';
import { BottomNav } from './components/BottomNav';
import { Login } from './pages/Login';
import { UpNext } from './pages/UpNext';
import { Discover } from './pages/Discover';
import { ShowDetail } from './pages/ShowDetail';
import { Calendar } from './pages/Calendar';
import { Stats } from './pages/Stats';
import { Profile } from './pages/Profile';

function AuthedRoutes() {
  const { loading } = useStore();

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-muted">Loading your library…</div>;
  }

  return (
    <HashRouter>
      <div className="mx-auto min-h-screen max-w-lg pb-20">
        <Routes>
          <Route path="/" element={<UpNext />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/show/:showId" element={<ShowDetail />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/profile" element={<Profile />} />
        </Routes>
      </div>
      <BottomNav />
    </HashRouter>
  );
}

function AppShell() {
  const { session, loading } = useAuth();

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-muted">Loading…</div>;
  }

  if (!session) {
    return <Login />;
  }

  return (
    <StoreProvider>
      <AuthedRoutes />
    </StoreProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

export default App;
