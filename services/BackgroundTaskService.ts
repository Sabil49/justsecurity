
// services/BackgroundTaskService.ts
import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import { notificationService } from './NotificationService';
import { scanService } from './ScanService';
import { telemetryService } from './TelemetryService';

// ============================================================================
// TASK DEFINITIONS (Must be at top level, before app initialization)
// ============================================================================

const PERIODIC_SCAN_TASK = 'PERIODIC_SCAN_TASK';
const TELEMETRY_SYNC_TASK = 'TELEMETRY_SYNC_TASK';

// ✅ CORRECT: Task definitions at module level
TaskManager.defineTask(PERIODIC_SCAN_TASK, async () => {
  try {
    console.log('[BACKGROUND] Periodic scan started');
    
    const results = await scanService.quickScan();
    const threatsFound = results.filter(r => r.isThreat).length;
    
    if (threatsFound > 0) {
      await notificationService.sendThreatNotification(threatsFound);
    }
    
    console.log(`[BACKGROUND] Scan complete: ${threatsFound} threats found`);
    
    return threatsFound > 0 
      ? BackgroundFetch.BackgroundFetchResult.NewData 
      : BackgroundFetch.BackgroundFetchResult.NoData;
  } catch (error) {
    console.error('[BACKGROUND_SCAN_ERROR]', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

TaskManager.defineTask(TELEMETRY_SYNC_TASK, async () => {
  try {
    console.log('[BACKGROUND] Telemetry sync started');
    
    await telemetryService.flushEvents();
    
    console.log('[BACKGROUND] Telemetry sync complete');
    
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (error) {
    console.error('[BACKGROUND_TELEMETRY_ERROR]', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

// ============================================================================
// SERVICE CLASS
// ============================================================================

class BackgroundTaskService {
  private isInitialized = false;

  /**
   * ✅ CORRECT: Register background tasks
   * Call this from App.tsx on app startup
   */
  async registerBackgroundTasks(): Promise<void> {
    try {
      // Prevent double registration
      if (this.isInitialized) {
        console.log('[BACKGROUND_TASKS] Already initialized');
        return;
      }

      // Check if tasks are already registered
      const isScanTaskRegistered = await TaskManager.isTaskRegisteredAsync(
        PERIODIC_SCAN_TASK
      );
      const isTelemetryTaskRegistered = await TaskManager.isTaskRegisteredAsync(
        TELEMETRY_SYNC_TASK
      );

      // Register periodic scan task
      if (!isScanTaskRegistered) {
        await BackgroundFetch.registerTaskAsync(PERIODIC_SCAN_TASK, {
          minimumInterval: 60 * 15, // 15 minutes (iOS minimum is 15 min)
          stopOnTerminate: false, // Continue after app closes
          startOnBoot: true, // Start on device boot (Android only)
        });
        console.log('[BACKGROUND_TASKS] Periodic scan registered');
      } else {
        console.log('[BACKGROUND_TASKS] Periodic scan already registered');
      }

      // Register telemetry sync task
      if (!isTelemetryTaskRegistered) {
        await BackgroundFetch.registerTaskAsync(TELEMETRY_SYNC_TASK, {
          minimumInterval: 60 * 30, // 30 minutes
          stopOnTerminate: false,
          startOnBoot: true,
        });
        console.log('[BACKGROUND_TASKS] Telemetry sync registered');
      } else {
        console.log('[BACKGROUND_TASKS] Telemetry sync already registered');
      }

      this.isInitialized = true;
      console.log('[BACKGROUND_TASKS] All tasks initialized');
    } catch (error) {
      console.error('[REGISTER_BACKGROUND_TASKS_ERROR]', error);
      throw error;
    }
  }

  /**
   * ✅ CORRECT: Unregister background tasks
   * Call this when user disables background scanning or logs out
   */
  async unregisterBackgroundTasks(): Promise<void> {
  const results = await Promise.allSettled([
    BackgroundFetch.unregisterTaskAsync(PERIODIC_SCAN_TASK),
    BackgroundFetch.unregisterTaskAsync(TELEMETRY_SYNC_TASK),
  ]);

  results.forEach((result, index) => {
    const taskName = index === 0 ? PERIODIC_SCAN_TASK : TELEMETRY_SYNC_TASK;
    if (result.status === 'rejected') {
      console.warn(`[BACKGROUND_TASKS] Failed to unregister ${taskName}:`, result.reason);
    }
  });

  this.isInitialized = false;
  console.log('[BACKGROUND_TASKS] Tasks unregistration complete');
  }

  /**
   * Check if background tasks are running
   */
  async getTasksStatus(): Promise<{
    scanTaskRegistered: boolean;
    telemetryTaskRegistered: boolean;
  }> {
    try {
      const [scanTaskRegistered, telemetryTaskRegistered] = await Promise.all([
        TaskManager.isTaskRegisteredAsync(PERIODIC_SCAN_TASK),
        TaskManager.isTaskRegisteredAsync(TELEMETRY_SYNC_TASK),
      ]);

      return {
        scanTaskRegistered,
        telemetryTaskRegistered,
      };
    } catch (error) {
      console.error('[GET_TASKS_STATUS_ERROR]', error);
      return {
        scanTaskRegistered: false,
        telemetryTaskRegistered: false,
      };
    }
  }

  /**
   * Update task intervals (requires unregister + register)
   */
 async updateTaskIntervals(
   scanInterval?: number,
   telemetryInterval?: number
 ): Promise<void> {
   try {
    // Only unregister and re-register tasks that have new intervals
     if (scanInterval) {
      try {
        await BackgroundFetch.unregisterTaskAsync(PERIODIC_SCAN_TASK);
      } catch {
        // Task might not be registered
      }
       await BackgroundFetch.registerTaskAsync(PERIODIC_SCAN_TASK, {
         minimumInterval: scanInterval,
         stopOnTerminate: false,
         startOnBoot: true,
       });
     }
     
     if (telemetryInterval) {
      try {
        await BackgroundFetch.unregisterTaskAsync(TELEMETRY_SYNC_TASK);
      } catch {
        // Task might not be registered
      }
       await BackgroundFetch.registerTaskAsync(TELEMETRY_SYNC_TASK, {
         minimumInterval: telemetryInterval,
         stopOnTerminate: false,
         startOnBoot: true,
       });
     }

     console.log('[BACKGROUND_TASKS] Intervals updated');
   } catch (error) {
     console.error('[UPDATE_TASK_INTERVALS_ERROR]', error);
    throw error;
   }
 }
} // Closing brace for BackgroundTaskService class
export const backgroundTaskService = new BackgroundTaskService();