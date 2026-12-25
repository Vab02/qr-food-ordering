import { useCallback, useEffect, useState } from 'react';
import HomePage from './pages/HomePage.jsx';
import MenuPage from './pages/MenuPage.jsx';
import TrackOrderPage from './pages/TrackOrderPage.jsx';
import KitchenPage from './pages/KitchenPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

function getCurrentRoute() {
  return window.location.pathname + window.location.search;
}

function App() {
  const [route, setRoute] = useState(getCurrentRoute);

  useEffect(() => {
    const handlePopState = () => setRoute(getCurrentRoute());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to) => {
    window.history.pushState({}, '', to);
    setRoute(getCurrentRoute());
    window.scrollTo({ top: 0 });
  }, []);

  const pathname = route.split('?')[0];

  if (pathname === '/menu') {
    return <MenuPage key={route} navigate={navigate} />;
  }
  if (pathname.startsWith('/track/')) {
    const trackingToken = decodeURIComponent(pathname.replace('/track/', ''));
    return <TrackOrderPage key={trackingToken} trackingToken={trackingToken} navigate={navigate} />;
  }
  if (pathname === '/kitchen') {
    return <KitchenPage navigate={navigate} />;
  }
  if (pathname === '/admin') {
    return <AdminPage navigate={navigate} />;
  }
  return <HomePage navigate={navigate} />;
}

export default App;
