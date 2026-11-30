import { Service } from '../models/Service.js';
import { Deployment } from '../models/Deployment.js';
import { monitorEngine } from '../services/monitorEngine.js';

export async function getServices(req, res) {
  try {
    const { module: mod, status, search } = req.query;
    const filter = {};

    if (mod) filter.module = mod;
    if (status) filter.lastStatus = status;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { serviceId: { $regex: search, $options: 'i' } },
        { module: { $regex: search, $options: 'i' } }
      ];
    }

    const services = await Service.find(filter).sort({ name: 1 });
    return res.status(200).json({ success: true, count: services.length, services });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getServiceById(req, res) {
  try {
    const { id } = req.params;
    const service = await Service.findOne({ serviceId: id });
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }

    const recentDeployments = await Deployment.find({ serviceId: id })
      .sort({ detectedAt: -1 })
      .limit(10);

    return res.status(200).json({ success: true, service, recentDeployments });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function createService(req, res) {
  try {
    const { serviceId, name, module: mod, url, home, enabled } = req.body;

    if (!serviceId || !name || !url) {
      return res.status(400).json({ success: false, message: 'serviceId, name, and url are required.' });
    }

    const existing = await Service.findOne({ serviceId });
    if (existing) {
      return res.status(409).json({ success: false, message: `Service with id '${serviceId}' already exists.` });
    }

    const service = await Service.create({
      serviceId,
      name,
      module: mod || '',
      url,
      home: home || '',
      enabled: enabled !== false
    });

    monitorEngine.broadcast('service_created', service);
    return res.status(201).json({ success: true, service });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function updateService(req, res) {
  try {
    const { id } = req.params;
    const updates = req.body;
    delete updates.serviceId; // Immutable ID

    const service = await Service.findOneAndUpdate({ serviceId: id }, updates, { new: true });
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }

    monitorEngine.broadcast('service_updated', service);
    return res.status(200).json({ success: true, service });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function deleteService(req, res) {
  try {
    const { id } = req.params;
    const service = await Service.findOneAndDelete({ serviceId: id });
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }

    monitorEngine.broadcast('service_deleted', { serviceId: id });
    return res.status(200).json({ success: true, message: `Service '${id}' deleted.` });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function toggleService(req, res) {
  try {
    const { id } = req.params;
    const service = await Service.findOne({ serviceId: id });
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }

    service.enabled = !service.enabled;
    await service.save();

    monitorEngine.broadcast('service_updated', service);
    return res.status(200).json({ success: true, service });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
