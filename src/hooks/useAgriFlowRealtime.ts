import { useEffect, useRef, useState } from 'react';
import { apiUrl } from '../config/api';

export interface RealtimeBookingPayload {
  id: string;
  tokenNumber: string;
  farmerId: string;
  centreId: string;
  slotId: string;
  crop: string;
  expectedQuantity: number;
  status: string;
  qrCode: string;
  travelMode: string;
  recommendedDepartureTime: string;
  createdAt: string;
  bookingChannel?: 'APP' | 'CALL_IVR' | 'OPERATOR_DESK';
  language?: 'kn' | 'en' | 'hi';
  callerPhone?: string;
  slotWindow?: string;
}

export interface LiveCallPayload {
  callSid: string;
  callerPhone: string;
  provider: string;
  step: string;
  language: string;
  crop?: string;
  quantityQtl?: number;
  transportMode?: string;
  tokenNumber?: string;
  callStatus: string;
  updatedAt: string;
}

export interface QueueRowPayload {
  token: string;
  farmer: string;
  crop: string;
  qtl: number;
  stage: string;
  wait: string;
  status: string;
  channel?: 'APP' | 'CALL_IVR' | 'OPERATOR_DESK';
  callerPhone?: string;
  centreId?: string;
  recommendedDeparture?: string;
}

export interface SmsLogPayload {
  id: string;
  recipientPhone: string;
  message: string;
  timestamp: string;
  status: string;
}

export interface IvrLogPayload {
  id: string;
  farmerPhone: string;
  tokenNumber: string;
  audioPromptText: string;
  timestamp: string;
}

export interface AgriFlowRealtimeEvent {
  type:
    | 'CONNECTED'
    | 'BOOKING_CREATED'
    | 'QUEUE_UPDATED'
    | 'CALL_STARTED'
    | 'CALL_STEP'
    | 'CALL_STATUS'
    | 'SMS_SENT'
    | 'IVR_LOGGED';
  payload: unknown;
  timestamp: string;
}

export function useAgriFlowRealtime(
  onEvent?: (event: AgriFlowRealtimeEvent) => void
): {
  connectionStatus: 'LIVE' | 'CONNECTING' | 'OFFLINE';
} {
  const [connectionStatus, setConnectionStatus] = useState<'LIVE' | 'CONNECTING' | 'OFFLINE'>(
    typeof EventSource === 'undefined' ? 'OFFLINE' : 'CONNECTING'
  );
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (typeof EventSource === 'undefined') return;

    const source = new EventSource(apiUrl('/api/realtime/stream'));

    source.onopen = () => {
      setConnectionStatus('LIVE');
    };

    source.onmessage = (msg) => {
      try {
        const parsed = JSON.parse(msg.data) as AgriFlowRealtimeEvent;
        if (parsed.type === 'CONNECTED') {
          setConnectionStatus('LIVE');
        }
        onEventRef.current?.(parsed);
      } catch {
        // Ignore malformed SSE packets
      }
    };

    source.onerror = () => {
      setConnectionStatus(
        source.readyState === EventSource.CLOSED ? 'OFFLINE' : 'CONNECTING'
      );
    };

    return () => {
      source.close();
    };
  }, []);

  return { connectionStatus };
}
