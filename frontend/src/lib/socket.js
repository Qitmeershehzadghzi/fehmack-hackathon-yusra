import { io } from 'socket.io-client';
import { SOCKET_URL } from './api';

let socketInstance = null;

/**
 * The backend authenticates Socket.IO with `handshake.auth.token`
 * (backend/src/services/realtime.js), so the JWT is passed through `auth`.
 */
export function connectSocket(token) {
  if (!token) return null;

  if (socketInstance) {
    if (socketInstance.auth?.token === token) return socketInstance;
    socketInstance.disconnect();
    socketInstance = null;
  }

  socketInstance = io(SOCKET_URL || window.location.origin, {
    auth: { token },
    transports: ['websocket', 'polling'],
    tryAllTransports: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1500,
    reconnectionDelayMax: 8000,
  });

  return socketInstance;
}

export function getSocket() {
  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  }
}
