import { Setting } from '../models/Setting.js';
import { Service } from '../models/Service.js';
import { monitorEngine } from '../services/monitorEngine.js';
import { sendGoogleChatNotification } from '../services/notifier.js';

export async function getSettings(req, res) {
  try {
    const settings = await monitorEngine.loadSettings();
    return res.status(200).json({ success: true, settings });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function updateSettings(req, res) {
  try {
    const { webhookUrl, intervalSeconds, notifyOnStart, enabled } = req.body;
    const settings = await monitorEngine.loadSettings();

    if (webhookUrl !== undefined) settings.webhookUrl = webhookUrl.trim();
    if (intervalSeconds !== undefined) settings.intervalSeconds = Math.max(5, parseInt(intervalSeconds, 10));
    if (notifyOnStart !== undefined) settings.notifyOnStart = Boolean(notifyOnStart);
    if (enabled !== undefined) settings.enabled = Boolean(enabled);

    await settings.save();
    await monitorEngine.restart();

    monitorEngine.broadcast('settings_updated', settings);
    return res.status(200).json({ success: true, settings });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function triggerManualCheck(req, res) {
  try {
    const results = await monitorEngine.check();
    return res.status(200).json({ success: true, results });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function testWebhook(req, res) {
  try {
    const { webhookUrl } = req.body;
    const settings = await monitorEngine.loadSettings();
    const targetWebhook = webhookUrl || settings.webhookUrl;

    if (!targetWebhook) {
      return res.status(400).json({ success: false, message: 'No webhook URL provided.' });
    }

    const sampleService = (await Service.findOne({ enabled: true })) || {
      name: 'BuildPulse Test',
      module: 'core',
      url: 'https://test1.tnedu.in/regulation/health',
      home: 'https://test1.tnedu.in/regulation-ui'
    };

    const result = await sendGoogleChatNotification({
      webhookUrl: targetWebhook,
      serviceName: sampleService.name,
      moduleName: sampleService.module,
      targetUrl: sampleService.url,
      homeUrl: sampleService.home,
      isTest: true
    });

    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
