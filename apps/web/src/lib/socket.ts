'use client';
import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { WS_URL } from './api';

export function useNamespaceSocket(
  namespace: string,
  onConnect?: (socket: Socket) => void,
  deps: unknown[] = [],
): React.MutableRefObject<Socket | null> {
  const ref = useRef<Socket | null>(null);

  useEffect(() => {
    const socket = io(`${WS_URL}${namespace}`, {
      transports: ['websocket'],
      autoConnect: true,
    });
    ref.current = socket;
    if (onConnect) socket.on('connect', () => onConnect(socket));
    return () => {
      socket.disconnect();
      ref.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return ref;
}
