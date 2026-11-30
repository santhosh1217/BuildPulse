import { Deployment } from '../models/Deployment.js';
import { Service } from '../models/Service.js';

export async function getDeployments(req, res) {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.serviceId) filter.serviceId = req.query.serviceId;
    if (req.query.module) filter.module = req.query.module;

    const [deployments, total] = await Promise.all([
      Deployment.find(filter).sort({ detectedAt: -1 }).skip(skip).limit(limit),
      Deployment.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      deployments
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getDashboardStats(req, res) {
  try {
    const services = await Service.find();
    const totalServices = services.length;
    const activeServices = services.filter(s => s.enabled).length;
    const healthyServices = services.filter(s => s.lastStatus === 'ok').length;
    const errorServices = services.filter(s => s.lastStatus === 'error').length;
    const unknownServices = services.filter(s => s.lastStatus === 'unknown').length;

    const totalDeployments = await Deployment.countDocuments();
    const totalChecks = services.reduce((acc, s) => acc + (s.totalChecks || 0), 0);

    const latencies = services.filter(s => s.lastLatencyMs > 0).map(s => s.lastLatencyMs);
    const avgLatency = latencies.length > 0
      ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
      : 0;

    // Distinct modules
    const modules = [...new Set(services.map(s => s.module).filter(Boolean))];

    return res.status(200).json({
      success: true,
      stats: {
        totalServices,
        activeServices,
        healthyServices,
        errorServices,
        unknownServices,
        totalDeployments,
        totalChecks,
        avgLatency,
        modules
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
