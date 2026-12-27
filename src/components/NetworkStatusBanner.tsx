'use client';

import { useEffect, useState } from 'react';
import { WifiOff, Wifi } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function NetworkStatusBanner() {
  const [offline, setOffline] = useState(false);
  const [justReconnected, setJustReconnected] = useState(false);

  useEffect(() => {
    const syncInitial = () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setOffline(true);
      }
    };
    syncInitial();

    const handleOffline = () => {
      setOffline(true);
      setJustReconnected(false);
    };

    const handleOnline = () => {
      setOffline(false);
      setJustReconnected(true);
      const t = setTimeout(() => setJustReconnected(false), 3000);
      return () => clearTimeout(t);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  return (
    <AnimatePresence>
      {(offline || justReconnected) && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -24 }}
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-[10002] flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold shadow-lg border ${
            offline
              ? 'bg-rose-600 text-white border-rose-500'
              : 'bg-emerald-600 text-white border-emerald-500'
          }`}
        >
          {offline ? (
            <>
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
              <span>Connection lost — check your internet and try again.</span>
            </>
          ) : (
            <>
              <Wifi className="h-3.5 w-3.5 shrink-0" />
              <span>Back online</span>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
