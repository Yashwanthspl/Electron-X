import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export default function RawPastePage() {
  const { slug } = useParams();
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRaw = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/paste/${slug}/raw`, {
          responseType: 'text',
        });
        setContent(res.data);
      } catch (err) {
        setError(err.response?.data || 'Failed to load paste.');
      } finally {
        setLoading(false);
      }
    };
    fetchRaw();
  }, [slug]);

  // Render raw text only — no Navbar, no UI chrome
  if (loading) {
    return (
      <pre style={{ margin: 0, padding: '1rem', fontFamily: 'monospace', background: '#0a0a0a', color: '#ccc', minHeight: '100vh' }}>
        Loading...
      </pre>
    );
  }

  if (error) {
    return (
      <pre style={{ margin: 0, padding: '1rem', fontFamily: 'monospace', background: '#0a0a0a', color: '#f87171', minHeight: '100vh' }}>
        {error}
      </pre>
    );
  }

  return (
    <pre style={{ margin: 0, padding: '1rem', fontFamily: 'monospace', background: '#0a0a0a', color: '#e5e7eb', minHeight: '100vh', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
      {content}
    </pre>
  );
}
