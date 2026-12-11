import { createRoot } from 'react-dom/client';
// fonts are bundled (English letters only, to keep the download small)
import '@fontsource/bricolage-grotesque/latin-400.css';
import '@fontsource/bricolage-grotesque/latin-600.css';
import '@fontsource/bricolage-grotesque/latin-800.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import Backdrop from './Backdrop.jsx';
import Player from './Player.jsx';
import Host from './Host.jsx';
import './style.css';

const Screen = location.pathname.startsWith('/host') ? Host : Player;

createRoot(document.getElementById('root')).render(
  <>
    <Backdrop />
    <Screen />
  </>,
);
