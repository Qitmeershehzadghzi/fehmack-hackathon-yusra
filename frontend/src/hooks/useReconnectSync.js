import { useEffect } from 'react';

/**
 * The socket may miss events while disconnected, so pages that show booking
 * data refresh themselves when the authenticated socket reconnects.
 */
export default function useReconnectSync(onReconnect) {
  useEffect(() => {
    const handler = () => onReconnect();
    window.addEventListener('sahulat:socket-connected', handler);
    return () => window.removeEventListener('sahulat:socket-connected', handler);
  }, [onReconnect]);
}
