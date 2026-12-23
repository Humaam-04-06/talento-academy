import { RouterProvider } from 'react-router-dom';
import { Providers } from '@/app/providers';
import { router } from '@/app/router';
import { Preloader } from '@/components/layout/Preloader';

export default function App() {
  return (
    <Providers>
      <Preloader />
      <RouterProvider router={router} />
    </Providers>
  );
}
