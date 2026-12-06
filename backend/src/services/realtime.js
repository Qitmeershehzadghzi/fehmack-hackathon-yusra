import { Server } from 'socket.io';
import { authenticateToken } from '../middleware/auth.js';
import { env } from '../config/env.js';

let io;
const room = (id) => 'user:' + id;

export function attachRealtime(server) {
  io = new Server(server, {
    cors: { origin: env.clientOrigins },
    allowRequest: (req, done) => done(null,
      !req.headers.origin || env.clientOrigins.includes(req.headers.origin)),
  });

  io.use(async (socket, next) => {
    try {
      const { user, expiresAt } = await authenticateToken(socket.handshake.auth.token);
      socket.data.userId = String(user._id);
      socket.data.expiresAt = expiresAt;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(room(socket.data.userId));
    const expire = () => {
      const remaining = socket.data.expiresAt - Date.now();
      if (remaining <= 0) return socket.disconnect(true);
      timer = setTimeout(expire, Math.min(remaining, 2147483647));
    };
    let timer;
    socket.once('disconnect', () => clearTimeout(timer));
    expire();
  });

  return io;
}

export function publishNotification(notification) {
  const target = io?.to(room(notification.recipient));
  target?.emit('notification:new', notification);
  const event = notification.type === 'new_job' ? 'job:new' : 'booking:updated';
  target?.emit(event, {
    _id: notification.booking,
    status: notification.status,
    trackingNumber: notification.trackingNumber,
    serviceTitle: notification.serviceName,
  });
}

export function getIO() {
  return io;
}

export function disconnectUser(id) {
  io?.in(room(id)).disconnectSockets(true);
}
