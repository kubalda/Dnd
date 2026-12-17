import { StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { App } from './App';
import { StoreProvider } from './store';
import type { Remote } from './lib/remote';
import './styles.css';
import './print.css';

/** Spustí kodex. S `remote` ukládá data na server (webová verze), jinak jen do prohlížeče. */
export function startApp(root: Root = createRoot(document.getElementById('root')!), remote?: Remote) {
  root.render(
    <StrictMode>
      <StoreProvider remote={remote}>
        <App />
      </StoreProvider>
    </StrictMode>,
  );
}
