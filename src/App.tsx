import { Suspense } from 'react';
import { RouterProvider } from 'react-router-dom';
import { LoadingFallback } from '@/components/common/LoadingFallback';
import { AppProviders } from '@/contexts/AppProviders';
import { router } from '@/routes';

export function App() {
  return (
    <AppProviders>
      <Suspense fallback={<LoadingFallback label="Loading Aesthetic Accessory…" />}>
        <RouterProvider router={router} />
      </Suspense>
    </AppProviders>
  );
}

export default App;
