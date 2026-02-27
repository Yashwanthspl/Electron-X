import { useState, useEffect } from 'react';

/**
 * Live countdown timer that shows time remaining until expiry.
 * Props:
 *   - expiresAt: ISO date string or Date
 *   - className: optional extra CSS classes
 */
export default function CountdownTimer({ expiresAt, className = '' }) {
  const [timeLeft, setTimeLeft] = useState(null);

  useEffect(() => {
    if (!expiresAt) return;

    const update = () => {
      const now = Date.now();
      const target = new Date(expiresAt).getTime();
      const diff = target - now;
      setTimeLeft(diff > 0 ? diff : 0);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  if (timeLeft === null || !expiresAt) return null;

  if (timeLeft <= 0) {
    return (
      <span className={`inline-flex items-center gap-1.5 text-red-400 ${className}`}>
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="font-medium">Expired</span>
      </span>
    );
  }

  const seconds = Math.floor(timeLeft / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours % 24 > 0 || days > 0) parts.push(`${hours % 24}h`);
  if (minutes % 60 > 0 || hours > 0) parts.push(`${minutes % 60}m`);
  parts.push(`${seconds % 60}s`);

  // Color: green > 1h, yellow > 10m, orange > 1m, red < 1m
  let color = 'text-green-400';
  if (timeLeft < 60 * 1000) color = 'text-red-400';
  else if (timeLeft < 10 * 60 * 1000) color = 'text-orange-400';
  else if (timeLeft < 60 * 60 * 1000) color = 'text-yellow-400';

  return (
    <span className={`inline-flex items-center gap-1.5 ${color} ${className}`}>
      <svg className="w-4 h-4 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span className="font-mono text-sm font-medium">{parts.join(' ')}</span>
      <span className="text-xs opacity-70">remaining</span>
    </span>
  );
}
