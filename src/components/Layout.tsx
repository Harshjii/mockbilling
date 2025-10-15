import { Link, useLocation } from 'react-router-dom';
import { ShoppingCart, BarChart3 } from 'lucide-react';
import { Button } from './ui/button';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <nav className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl md:text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Mocktail Shop
            </h1>
            <div className="flex gap-1 md:gap-2">
              <Link to="/">
                <Button
                  variant={location.pathname === '/' ? 'default' : 'outline'}
                  className="gap-1 md:gap-2 text-sm md:text-base"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span className="hidden sm:inline">POS</span>
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button
                  variant={location.pathname === '/dashboard' ? 'default' : 'outline'}
                  className="gap-1 md:gap-2 text-sm md:text-base"
                >
                  <BarChart3 className="w-4 h-4" />
                  <span className="hidden sm:inline">Dashboard</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>
      <main className="container mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  );
};
