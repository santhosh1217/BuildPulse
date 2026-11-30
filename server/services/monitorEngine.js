import { EventEmitter } from 'node:events';
import { Service } from '../models/Service.js';
import { Deployment } from '../models/Deployment.js';
import { Setting } from '../models/Setting.js';
import { sendGoogleChatNotification, formatTime } from './notifier.js';

export class MonitorEngine extends EventEmitter {
  constructor(io = null) {
    super();
    this.io = io;
    this.timer = null;
    this.isChecking = false;
    this.settings = null;
  }

  setIO(io) {
    this.io = io;
  }

  async loadSettings() {
    let s = await Setting.findOne({ key: 'system_config' });
    if (!s) {
      s = await Setting.create({
        key: 'system_config',
        webhookUrl: process.env.WEBHOOK_URL || '',
        intervalSeconds: parseInt(process.env.CHECK_INTERVAL_SECONDS, 10) || 15,
        notifyOnStart: process.env.NOTIFY_ON_START === 'true',
        enabled: true
      });
    }
    this.settings = s;
    return s;
  }

  broadcast(event, payload) {
    this.emit(event, payload);
    if (this.io) {
      this.io.emit(event, payload);
    }
  }

  async checkSingleService(service) {
    const startTime = performance.now();
    const checkTime = formatTime();
    const targetUrl = service.url;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      const response = await fetch(targetUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'BuildPulse-Monitor/2.0',
          'Accept': 'application/json, text/plain, */*'
        }
      });
      clearTimeout(timeoutId);

      const latencyMs = Math.round(performance.now() - startTime);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      const body = await response.json();
      const currentBuildTime = body.buildTime;
      const currentStatus = body.status || 'ok';
      const previousBuildTime = service.lastBuildTime;

      service.totalChecks += 1;
      service.lastCheckTimestamp = body.timestamp || checkTime;
      service.lastStatus = currentStatus;
      service.lastLatencyMs = latencyMs;
      service.lastError = null;

      // Detection: Build time has changed!
      if (previousBuildTime && currentBuildTime && currentBuildTime !== previousBuildTime) {
        console.log(`\n🎉 [${service.name}] DEPLOYMENT DETECTED!`);
        console.log(`   Previous: ${previousBuildTime} ➔ New: ${currentBuildTime}`);

        service.totalDeployments += 1;
        service.lastBuildTime = currentBuildTime;
        await service.save();

        let webhookResult = null;
        if (this.settings && this.settings.webhookUrl) {
          webhookResult = await sendGoogleChatNotification({
            webhookUrl: this.settings.webhookUrl,
            serviceName: service.name,
            moduleName: service.module || '',
            targetUrl,
            homeUrl: service.home || targetUrl,
            previousBuildTime,
            newBuildTime: currentBuildTime,
            status: currentStatus,
            latencyMs
          });
          console.log(`   Google Chat Alert: ${webhookResult.success ? 'Delivered ✅' : 'Failed ❌ ' + (webhookResult.error || webhookResult.reason)}`);
        }

        const deployment = await Deployment.create({
          serviceId: service.serviceId,
          serviceName: service.name,
          module: service.module || '',
          targetUrl,
          previousBuildTime,
          newBuildTime: currentBuildTime,
          status: currentStatus,
          latencyMs,
          webhookDelivered: webhookResult ? webhookResult.success : false,
          webhookError: webhookResult ? (webhookResult.error || webhookResult.reason) : null,
          formattedDetectedAt: checkTime
        });

        this.broadcast('deployment_detected', {
          service,
          deployment
        });
      } else if (!previousBuildTime && currentBuildTime) {
        // Initial build time recorded without false alarm
        console.log(`ℹ️ [${service.name}] Initial build time recorded: ${currentBuildTime}`);
        service.lastBuildTime = currentBuildTime;
        await service.save();

        if (this.settings && this.settings.notifyOnStart && this.settings.webhookUrl) {
          await sendGoogleChatNotification({
            webhookUrl: this.settings.webhookUrl,
            serviceName: service.name,
            moduleName: service.module || '',
            targetUrl,
            homeUrl: service.home || targetUrl,
            message: `BuildPulse active. Initial buildTime: \`${currentBuildTime}\``
          });
        }

        this.broadcast('initial_recorded', { service, checkTime, latencyMs });
      } else {
        await service.save();
        this.broadcast('check_passed', { service, checkTime, latencyMs });
      }

      return {
        success: true,
        serviceId: service.serviceId,
        serviceName: service.name,
        buildTime: currentBuildTime,
        status: currentStatus,
        latencyMs,
        checkTime
      };
    } catch (err) {
      const latencyMs = Math.round(performance.now() - startTime);
      service.totalChecks += 1;
      service.lastCheckTimestamp = checkTime;
      service.lastStatus = 'error';
      service.lastLatencyMs = latencyMs;
      service.lastError = err.message;
      await service.save();

      console.error(`❌ [${service.name}] Check failed: ${err.message} (${latencyMs}ms)`);

      this.broadcast('check_failed', {
        service,
        error: err.message,
        checkTime,
        latencyMs
      });

      return {
        success: false,
        serviceId: service.serviceId,
        serviceName: service.name,
        error: err.message,
        latencyMs,
        checkTime
      };
    }
  }

  async check() {
    if (this.isChecking) {
      return { inProgress: true };
    }
    this.isChecking = true;
    const checkTimestamp = formatTime();
    this.broadcast('check_started', { timestamp: checkTimestamp });

    try {
      const services = await Service.find({ enabled: true });
      const checkPromises = services.map(service => this.checkSingleService(service));
      const results = await Promise.allSettled(checkPromises);
      this.isChecking = false;
      return results.map(r => (r.status === 'fulfilled' ? r.value : { success: false, error: r.reason?.message }));
    } catch (err) {
      this.isChecking = false;
      console.error('Error during monitor check cycle:', err.message);
      return [];
    }
  }

  async start() {
    await this.loadSettings();
    if (this.timer) {
      clearInterval(this.timer);
    }

    if (!this.settings.enabled) {
      console.log('⏸️ BuildPulse monitor is currently disabled in settings.');
      return;
    }

    const intervalSeconds = Math.max(5, this.settings.intervalSeconds || 15);
    console.log(`🚀 BuildPulse Monitor started. Polling every ${intervalSeconds}s`);

    // Run first check
    this.check();

    this.timer = setInterval(() => {
      this.check();
    }, intervalSeconds * 1000);

    this.broadcast('monitor_started', { intervalSeconds });
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      console.log('⏸️ BuildPulse Monitor stopped.');
      this.broadcast('monitor_stopped', {});
    }
  }

  async restart() {
    this.stop();
    await this.start();
  }
}

export const monitorEngine = new MonitorEngine();
