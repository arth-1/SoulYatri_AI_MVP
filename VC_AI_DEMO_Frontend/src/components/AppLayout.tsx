'use client';

import { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { NavigationHeader } from '@/components';

interface AppLayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const pathname = usePathname();
  
  // Determine if we should show navigation based on the current route
  const showNavigation = pathname !== '/';
  
  // Determine page title based on route
  const getPageTitle = () => {
    switch (pathname) {
      case '/chat':
        return 'Text Chat';
      case '/voice':
        return 'Voice Chat';
      default:
        return undefined;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-tangerine-50 to-chamoisee-50">
      {showNavigation && (
        <NavigationHeader 
          title={getPageTitle()}
          showBackButton={pathname !== '/'}
        />
      )}
      
      <main className={showNavigation ? 'pt-0' : ''}>
        {children}
      </main>
    </div>
  );
}
