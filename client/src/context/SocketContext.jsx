import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import api from '../services/api';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    try {
      const { data } = await api.get('/notifications?unreadOnly=true');
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore transient errors
    }
  };

  useEffect(() => {
    refreshUnreadCount();
    const token = localStorage.getItem('foodbridge_token');
    const url = import.meta.env.VITE_SOCKET_URL || undefined;
    const sock = io(url, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    sock.on('notification:new', (notification) => {
      setUnreadCount((c) => c + 1);
      toast(notification.title, {
        icon: notification.type === 'EMERGENCY_ALERT' ? '🚨' : '🔔',
      });
    });

    sock.on('disaster:alert', (disaster) => {
      toast.error(`Emergency Alert: ${disaster.disasterName} (${disaster.priorityLevel})`, {
        duration: 6000,
      });
    });

    setSocket(sock);
    return () => {
      sock.disconnect();
    };
  }, [user?._id]);

  return (
    <SocketContext.Provider value={{ socket, unreadCount, setUnreadCount, refreshUnreadCount }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
