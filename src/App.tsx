import { StoreProvider, useStore } from './store';
import { LoginPage } from './pages/LoginPage';
import { DashboardShell } from './pages/DashboardShell';

function AppContent() {
  const { currentUser } = useStore();
  return currentUser ? <DashboardShell /> : <LoginPage />;
}

export default function App() {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  );
}
