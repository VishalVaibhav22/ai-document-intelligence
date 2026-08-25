import Sidebar from './Sidebar';
import AppHeader from './AppHeader';

// Shared shell for the authenticated pages: sidebar on desktop, a
// collapsible top bar on mobile.
function AppLayout({ children }) {
  return (
    <div className="h-screen flex flex-col md:flex-row bg-canvas">
      <Sidebar />
      <AppHeader />
      <main className="flex-1 min-h-0 overflow-y-auto">{children}</main>
    </div>
  );
}

export default AppLayout;
