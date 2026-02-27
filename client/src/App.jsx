import { Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import ViewPaste from './pages/ViewPaste';
import UploadPage from './pages/UploadPage';
import ViewFile from './pages/ViewFile';
import ViewPastePage from './pages/ViewPastePage';
import ViewFilePage from './pages/ViewFilePage';
import RawPastePage from './pages/RawPastePage';
import AboutPage from './pages/AboutPage';
import NotFoundPage from './pages/NotFoundPage';

function App() {
  const location = useLocation();
  const isRawPage = location.pathname.startsWith('/raw/');

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#1f2937', color: '#f3f4f6', border: '1px solid #374151' },
          success: { iconTheme: { primary: '#22c55e', secondary: '#f3f4f6' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#f3f4f6' } },
        }}
      />
      {!isRawPage && <Navbar />}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/upload" element={<HomePage />} />
        <Route path="/view" element={<ViewPaste />} />
        <Route path="/upload" element={<UploadPage />} />
        <Route path="/view-file" element={<ViewFile />} />
        <Route path="/p/:slug" element={<ViewPastePage />} />
        <Route path="/f/:slug" element={<ViewFilePage />} />
        <Route path="/raw/:slug" element={<RawPastePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}

export default App;
