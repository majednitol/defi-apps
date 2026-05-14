import { useEffect, useCallback } from 'react';
import { API_URL } from './Helper';

export const useWeb3Socket = (onUpdate) => {
  const connect = useCallback(() => {
    const wsUrl = API_URL.replace('http', 'ws') + '/ws';
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      console.log('Connected to DeFi Real-time API');
    };

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (onUpdate) {
          onUpdate(message);
        }
      } catch (err) {
        console.error('Failed to parse WS message:', err);
      }
    };

    socket.onclose = () => {
      console.log('Disconnected from DeFi API. Reconnecting...');
      setTimeout(connect, 3000);
    };

    socket.onerror = (err) => {
      console.error('WebSocket error:', err);
      socket.close();
    };

    return socket;
  }, [onUpdate]);

  useEffect(() => {
    const socket = connect();
    return () => socket.close();
  }, [connect]);
};
