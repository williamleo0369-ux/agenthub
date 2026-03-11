// AgentHub WebSocket Service
// Real-time Communication Layer
// 路径: src/lib/websocket.ts

import { getAuthToken } from './api';

export type WebSocketStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface WebSocketMessage {
  type: string;
  payload: unknown;
}

// Event callbacks
type EventCallback = (data: unknown) => void;

class WebSocketService {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private eventHandlers: Map<string, Set<EventCallback>> = new Map();
  private status: WebSocketStatus = 'disconnected';
  private statusCallbacks: Set<(status: WebSocketStatus) => void> = new Set();

  constructor() {
    this.url = import.meta.env.VITE_WS_URL || 'ws://localhost:3001';
  }

  // Connection management
  connect(): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return;
    }

    this.setStatus('connecting');

    const token = getAuthToken();
    const wsUrl = token ? `${this.url}?token=${token}` : this.url;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('[WS] Connected to server');
        this.reconnectAttempts = 0;
        this.setStatus('connected');
      };

      this.ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (error) {
          console.error('[WS] Failed to parse message:', error);
        }
      };

      this.ws.onclose = () => {
        console.log('[WS] Connection closed');
        this.setStatus('disconnected');
        this.attemptReconnect();
      };

      this.ws.onerror = (error) => {
        console.error('[WS] Error:', error);
        this.setStatus('error');
      };
    } catch (error) {
      console.error('[WS] Failed to connect:', error);
      this.setStatus('error');
      this.attemptReconnect();
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.reconnectAttempts = this.maxReconnectAttempts; // Prevent reconnect
    this.setStatus('disconnected');
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('[WS] Max reconnect attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    console.log(`[WS] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);

    setTimeout(() => {
      this.connect();
    }, delay);
  }

  private handleMessage(message: WebSocketMessage): void {
    const handlers = this.eventHandlers.get(message.type);
    if (handlers) {
      handlers.forEach((callback) => callback(message.payload));
    }

    // Also emit to wildcard handlers
    const wildcardHandlers = this.eventHandlers.get('*');
    if (wildcardHandlers) {
      wildcardHandlers.forEach((callback) => callback(message));
    }
  }

  private setStatus(status: WebSocketStatus): void {
    this.status = status;
    this.statusCallbacks.forEach((callback) => callback(status));
  }

  // Send messages
  send(type: string, payload?: unknown): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, payload }));
    } else {
      console.warn('[WS] Cannot send message: not connected');
    }
  }

  // Event handling
  on(event: string, callback: EventCallback): () => void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    this.eventHandlers.get(event)!.add(callback);

    // Return unsubscribe function
    return () => {
      this.eventHandlers.get(event)?.delete(callback);
    };
  }

  off(event: string, callback: EventCallback): void {
    this.eventHandlers.get(event)?.delete(callback);
  }

  onStatusChange(callback: (status: WebSocketStatus) => void): () => void {
    this.statusCallbacks.add(callback);
    callback(this.status); // Immediate callback with current status

    return () => {
      this.statusCallbacks.delete(callback);
    };
  }

  // Get connection status
  getStatus(): WebSocketStatus {
    return this.status;
  }

  isConnected(): boolean {
    return this.status === 'connected';
  }

  // Join user room for personalized updates
  joinRoom(userId: string): void {
    this.send('join-room', { userId });
  }

  // Request skill update
  requestSkillUpdate(skillId: string): void {
    this.send('skill-update-request', { skillId });
  }
}

// Export singleton instance
export const wsService = new WebSocketService();

// Convenience hooks for common events
export const wsEvents = {
  // Skill events
  onSkillUpdate: (callback: (data: unknown) => void) =>
    wsService.on('skill-update', callback),

  onSkillInstall: (callback: (data: unknown) => void) =>
    wsService.on('skill-install', callback),

  onSkillUninstall: (callback: (data: unknown) => void) =>
    wsService.on('skill-uninstall', callback),

  // Execution events
  onExecutionStart: (callback: (data: unknown) => void) =>
    wsService.on('execution-start', callback),

  onExecutionProgress: (callback: (data: unknown) => void) =>
    wsService.on('execution-progress', callback),

  onExecutionComplete: (callback: (data: unknown) => void) =>
    wsService.on('execution-complete', callback),

  onExecutionError: (callback: (data: unknown) => void) =>
    wsService.on('execution-error', callback),

  // Sync events
  onSyncComplete: (callback: (data: unknown) => void) =>
    wsService.on('sync-complete', callback),

  // Wildcard handler
  onAny: (callback: (message: WebSocketMessage) => void) =>
    wsService.on('*', callback),
};

export default wsService;
