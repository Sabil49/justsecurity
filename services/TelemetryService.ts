// services/TelemetryService.ts
import { storage } from '../utils/storage';
import { apiPost } from './api';

interface TelemetryEvent {
  eventType: string;
  eventData: Record<string, any>;
  timestamp: string;
}
class TelemetryService {
  private readonly BATCH_SIZE = 20;
  private readonly FLUSH_INTERVAL = 5 * 60 * 1000; // 5 minutes
  private eventQueue: TelemetryEvent[] = [];
  private flushTimer: ReturnType<typeof setInterval> | null = null;
  private isFlushInProgress = false;

  private flushPromise: Promise<void> | null = null;
  private isDestroyed = false;

  initialize() {
    // Prevent multiple initialization
    if (this.flushTimer) {
      return;
    }

    // Auto-flush events periodically
    this.flushTimer = setInterval(() => {
      this.flushEvents();
    }, this.FLUSH_INTERVAL);
  }
  async logEvent(eventType: string, eventData: Record<string, any>): Promise<void> {
    try {
      if (this.isDestroyed) {
        return;
      }

      // Redact PII before logging
      const sanitizedData = this.redactPII(eventData);

      const event: TelemetryEvent = {
        eventType,
        eventData: sanitizedData,
        timestamp: new Date().toISOString(),
      };

      this.eventQueue.push(event);

      // Flush if batch size reached
      if (this.eventQueue.length >= this.BATCH_SIZE) {
        this.flushEvents().catch(err => 
          console.error('[TELEMETRY_LOG_ERROR]', err)
        );
      }
    } catch (error) {
      console.error('[TELEMETRY_LOG_ERROR]', error);
    }
  }
  // --------------------------------------------------
  // Flush queued telemetry events
  // --------------------------------------------------
  async flushEvents(): Promise<void> {
    // If a flush is already running, wait for it
    if (this.flushPromise) {
      return this.flushPromise;
    }

    // Nothing to flush
    if (this.eventQueue.length === 0) {
      return;
    }

    this.isFlushInProgress = true;

    this.flushPromise = (async () => {
      try {
         const deviceId = await storage.getDeviceId();
        while (this.eventQueue.length > 0) {
          const eventsToSend = this.eventQueue.slice(0, this.BATCH_SIZE);

          await apiPost('/telemetry/batch', {
            events: eventsToSend,
            deviceId
          });

          // Remove only what was successfully sent
          this.eventQueue.splice(0, eventsToSend.length);

          console.log(
            `[TELEMETRY] Flushed ${eventsToSend.length} events`
          );

          // If destroy() was called, continue flushing remaining events
          if (this.isDestroyed && this.eventQueue.length === 0) {
            break;
          }
        }
      } catch (error) {
        console.error('[TELEMETRY_FLUSH_ERROR]', error);
        // Events remain in queue for retry
      } finally {
        this.isFlushInProgress = false;
        this.flushPromise = null;
      }
    })();

    return this.flushPromise;
  }

  // --------------------------------------------------
  // Graceful shutdown
  // --------------------------------------------------
  async destroy(): Promise<void> {
    this.isDestroyed = true;

    // Clear the flush timer to prevent further automatic flushes
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }

    // Wait for any in-progress flush to finish
    if (this.flushPromise) {
      await this.flushPromise;
    }

    // Final flush attempt
    await this.flushEvents();
  }

  // --------------------------------------------------
  // Queue events safely
  // --------------------------------------------------
  private enqueue(event: TelemetryEvent): void {
    if (this.isDestroyed) {
      return;
    }
    this.eventQueue.push(event);
  }
  // --------------------------------------------------
  // Redact PII from data
  // Note: deviceId in event data is redacted, but the
  // telemetry service's own deviceId is sent as metadata
  // --------------------------------------------------
  private redactPII(data: Record<string, any>): Record<string, any> {
    // List of PII fields to redact
    const piiFields = [
      'email',
      'phone',
      'phoneNumber',
      'address',
      'ssn',
      'creditCard',
      'name',
      'userId',
      'deviceId',
      'imei',
      'imsi',
      'mac',
      'macAddress',
    ];

    const redactRecursive = (obj: any): any => {
      if (obj === null || typeof obj !== 'object') {
        return obj;
      }

      if (Array.isArray(obj)) {
        return obj.map(item => redactRecursive(item));
      }

      const redacted: Record<string, any> = {};
      for (const [key, value] of Object.entries(obj)) {
        if (piiFields.some(field => key.toLowerCase() === field.toLowerCase())) {
          redacted[key] = '[REDACTED]';
        } else {
          redacted[key] = redactRecursive(value);
        }
      }
      return redacted;
    };

    return redactRecursive(data);
  }
}

export const telemetryService = new TelemetryService();