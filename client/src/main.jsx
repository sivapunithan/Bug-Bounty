import { createRoot } from 'react-dom/client';
// fonts are bundled, so they work without a connection to a font website
import '@fontsource/bricolage-grotesque/400.css';
import '@fontsource/bricolage-grotesque/500.css';
import '@fontsource/bricolage-grotesque/600.css';
import '@fontsource/bricolage-grotesque/800.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/700.css';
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
