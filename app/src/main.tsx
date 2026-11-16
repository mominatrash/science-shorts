import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import './styles.css';
import {Home} from './pages/Home';
import {EpisodePage} from './pages/Episode';
import {SettingsPage} from './pages/Settings';
import {ModesPage} from './pages/Modes';

/** راوتر بسيط بالـhash: #/ ، #/ep/<id> ، #/settings ، #/modes */
const useHash = () => {
  const [h, setH] = useState(location.hash.slice(1) || '/');
  useEffect(() => {
    const on = () => setH(location.hash.slice(1) || '/');
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return h;
};

const App: React.FC = () => {
  const h = useHash();
  const ep = h.match(/^\/ep\/([^/]+)/)?.[1];
  const nav = [['/', 'الحلقات'], ['/modes', 'الأوضاع'], ['/settings', 'الإعدادات']];
  return (
    <>
      <div className="top">
        <div className="brand">استوديو <b>الحلقات</b></div>
        <nav className="row">
          {nav.map(([p, l]) => <a key={p} href={`#${p}`} className={(p === '/' ? h === '/' || !!ep : h.startsWith(p)) ? 'on' : ''}>{l}</a>)}
        </nav>
      </div>
      <div className="page">
        {ep ? <EpisodePage id={ep} /> : h.startsWith('/settings') ? <SettingsPage /> : h.startsWith('/modes') ? <ModesPage /> : <Home />}
      </div>
    </>
  );
};

createRoot(document.getElementById('root')!).render(<App />);
