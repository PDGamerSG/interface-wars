import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/inter';
import '@fontsource-variable/geist-mono';
import '@fontsource/silkscreen/400.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/home.css';
import './styles/pages.css';
import { FlagProvider } from './lib/flags';
import { Shell } from './components/Shell';
import { Loading } from './components/ui';
import Home from './pages/Home';

const Arena = lazy(() => import('./pages/Arena'));
const Trials = lazy(() => import('./pages/Trials'));
const TrialPage = lazy(() => import('./pages/TrialPage'));
const Method = lazy(() => import('./pages/Method'));
const NotFound = lazy(() => import('./pages/NotFound'));

const page = (node: React.ReactNode) => <Suspense fallback={<Loading />}>{node}</Suspense>;

const router = createBrowserRouter([
  {
    element: <Shell />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/arena', element: page(<Arena />) },
      { path: '/arena/:template', element: page(<Arena />) },
      { path: '/trials', element: page(<Trials />) },
      { path: '/trials/:id', element: page(<TrialPage />) },
      { path: '/method', element: page(<Method />) },
      { path: '*', element: page(<NotFound />) },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FlagProvider>
      <RouterProvider router={router} />
    </FlagProvider>
  </StrictMode>,
);
