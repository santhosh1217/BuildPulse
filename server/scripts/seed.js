import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Service } from '../models/Service.js';
import { Setting } from '../models/Setting.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REFERENCE_CONFIG = 'D:\\Modules\\health-build-monitor\\data\\config.json';

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB for seeding');

    // 1. Seed Admin & Viewer Users
    let admin = await User.findOne({ email: 'admin@buildpulse.io' });
    if (!admin) {
      admin = await User.create({
        name: 'BuildPulse Admin',
        email: 'admin@buildpulse.io',
        password: 'adminpassword123',
        role: 'admin'
      });
      console.log('👤 Created Default Admin: admin@buildpulse.io / adminpassword123');
    } else {
      console.log('ℹ️ Admin user already exists.');
    }

    let viewer = await User.findOne({ email: 'viewer@buildpulse.io' });
    if (!viewer) {
      viewer = await User.create({
        name: 'BuildPulse Viewer',
        email: 'viewer@buildpulse.io',
        password: 'viewerpassword123',
        role: 'viewer'
      });
      console.log('👤 Created Default Viewer: viewer@buildpulse.io / viewerpassword123');
    }

    // 2. Load Reference Configuration
    let refConfig = { services: [], webhookUrl: '', intervalSeconds: 15 };
    if (fs.existsSync(REFERENCE_CONFIG)) {
      refConfig = JSON.parse(fs.readFileSync(REFERENCE_CONFIG, 'utf-8'));
    }

    // 3. Seed Settings
    let setting = await Setting.findOne({ key: 'system_config' });
    if (!setting) {
      setting = await Setting.create({
        key: 'system_config',
        webhookUrl: refConfig.webhookUrl || process.env.WEBHOOK_URL || '',
        intervalSeconds: refConfig.intervalSeconds || 15,
        notifyOnStart: false,
        enabled: true
      });
      console.log('⚙️ Initialized system settings');
    }

    // 4. Seed Reference Services
    let createdCount = 0;
    for (const s of refConfig.services || []) {
      const existing = await Service.findOne({ serviceId: s.id });
      if (!existing) {
        await Service.create({
          serviceId: s.id,
          name: s.name,
          module: s.module || '',
          url: s.url,
          home: s.home || '',
          enabled: s.enabled !== false
        });
        createdCount++;
      }
    }
    console.log(`📦 Seeded ${createdCount} reference microservices into MongoDB`);

    const totalInDb = await Service.countDocuments();
    console.log(`🚀 Total services currently active in MongoDB: ${totalInDb}`);

    await mongoose.disconnect();
    console.log('🎉 Seeding successfully completed!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  }
}

seed();
