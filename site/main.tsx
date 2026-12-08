// Static entry for GitHub Pages: the same app, without the vinext server.
import { createRoot } from 'react-dom/client';
import '../app/globals.css';
import Zyper from '../app/page';

createRoot(document.getElementById('root')!).render(<Zyper />);
