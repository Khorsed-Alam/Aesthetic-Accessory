import { Suspense } from 'react';
import { RouterProvider } from 'react-router-dom';
import { LoadingFallback } from '@/components/common/LoadingFallback';
import { SplashScreen } from '@/components/common/SplashScreen';
import { AppProviders } from '@/contexts/AppProviders';
import { router } from '@/routes';

export function App() {
  return (
    <AppProviders>
      <SplashScreen />
      <Suspense fallback={<LoadingFallback label="Loading Aesthetic Accessory…" />}>
        <RouterProvider router={router} />
      </Suspense>
    </AppProviders>
  );
}

export default App;
