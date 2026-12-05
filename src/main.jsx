import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import MainPage from './pages/main/index.jsx';
import './styles/app.css';


createRoot(document.getElementById('root')).render(<StrictMode>
    <MainPage />
</StrictMode>);
