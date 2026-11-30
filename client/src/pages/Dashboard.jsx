import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import {
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  Zap,
  ExternalLink,
  RefreshCw,
  Search,
  Filter,
  Rocket,
  ShieldAlert,
  ChevronDown
} from 'lucide-react';

export function Dashboard() {
  const { isAdmin } = useAuth();
  const { socket } = useSocket();

  const [stats, setStats] = useState(null);
  const [services, setServices] = useState([]);
  const [recentDeployments, setRecentDeployments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedModule, setSelectedModule] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  const fetchDashboardData = async () => {
    try {
      const [statsRes, servicesRes, historyRes] = await Promise.all([
        api.get('/history/stats'),
        api.get('/services'),
        api.get('/history?limit=8')
      ]);

      if (statsRes.data.success) setStats(statsRes.data.stats);
      if (servicesRes.data.success) setServices(servicesRes.data.services);
      if (historyRes.data.success) setRecentDeployments(historyRes.data.deployments);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Real-time socket event listeners
  useEffect(() => {
    if (!socket) return;

    socket.on('check_started', () => {
      setChecking(true);
    });

    socket.on('check_passed', ({ service }) => {
      setServices((prev) =>
        prev.map((s) => (s.serviceId === service.serviceId ? service : s))
      );
    });

    socket.on('check_failed', ({ service }) => {
      setServices((prev) =>
        prev.map((s) => (s.serviceId === service.serviceId ? service : s))
      );
    });

    socket.on('deployment_detected', ({ service, deployment }) => {
      setServices((prev) =>
        prev.map((s) => (s.serviceId === service.serviceId ? service : s))
      );
      setRecentDeployments((prev) => [deployment, ...prev.slice(0, 7)]);
      // Refresh stats
      api.get('/history/stats').then((res) => {
        if (res.data.success) setStats(res.data.stats);
      });
    });

    socket.on('service_updated', (service) => {
      setServices((prev) =>
        prev.map((s) => (s.serviceId === service.serviceId ? service : s))
      );
    });

    return () => {
      socket.off('check_started');
      socket.off('check_passed');
      socket.off('check_failed');
      socket.off('deployment_detected');
      socket.off('service_updated');
    };
  }, [socket]);

  const handleManualCheck = async () => {
    if (!isAdmin) return;
    setChecking(true);
    try {
      await api.post('/settings/check-now');
      await fetchDashboardData();
    } catch (err) {
      console.error('Manual check error:', err);
    } finally {
      setTimeout(() => setChecking(false), 1200);
    }
  };

  const handleToggleService = async (serviceId) => {
    if (!isAdmin) return;
    try {
      const res = await api.patch(`/services/${serviceId}/toggle`);
      if (res.data.success) {
        setServices((prev) =>
          prev.map((s) => (s.serviceId === serviceId ? res.data.service : s))
        );
      }
    } catch (err) {
      console.error('Toggle error:', err);
    }
  };

  // Filter services
  const filteredServices = services.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.serviceId.toLowerCase().includes(search.toLowerCase()) ||
      s.url.toLowerCase().includes(search.toLowerCase());
    const matchesModule = selectedModule === 'all' || s.module === selectedModule;
    const matchesStatus =
      selectedStatus === 'all' ||
      (selectedStatus === 'ok' && s.lastStatus === 'ok') ||
      (selectedStatus === 'error' && s.lastStatus === 'error') ||
      (selectedStatus === 'disabled' && !s.enabled);
    return matchesSearch && matchesModule && matchesStatus;
  });

  const modulesList = stats?.modules || [];

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-gray-800">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Live Health & Build Monitor</span>
            {checking && (
              <span className="flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <RefreshCw className="w-3 h-3 animate-spin" /> Polling endpoints...
              </span>
            )}
          </h1>
          <p className="text-gray-400 text-xs sm:text-sm mt-0.5">
            Continuously tracking build timestamps and uptime across microservice environments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              onClick={handleManualCheck}
              disabled={checking}
              className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all shadow-md shadow-indigo-600/20 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
              Check Now
            </button>
          )}
          <button
            onClick={fetchDashboardData}
            title="Refresh View"
            className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm transition-colors border border-gray-700"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="glass-panel p-4 rounded-xl">
          <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
            <span>Total Endpoints</span>
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tracking-tight">
            {stats?.totalServices ?? '--'}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">
            {stats?.activeServices ?? '--'} active polling
          </div>
        </div>

        <div className="glass-panel p-4 rounded-xl border-l-2 border-l-emerald-500">
          <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
            <span>Healthy (OK)</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-400 tracking-tight">
            {stats?.healthyServices ?? '--'}
          </div>
          <div className="text-[11px] text-emerald-500/80 mt-1">
            Endpoints passing health check
          </div>
        </div>

        <div className="glass-panel p-4 rounded-xl border-l-2 border-l-rose-500">
          <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
            <span>Errors / Offline</span>
            <XCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-400 tracking-tight">
            {stats?.errorServices ?? '--'}
          </div>
          <div className="text-[11px] text-rose-500/80 mt-1">
            HTTP 5xx or connection issues
          </div>
        </div>

        <div className="glass-panel p-4 rounded-xl">
          <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
            <span>Deployments</span>
            <Rocket className="w-4 h-4 text-purple-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-purple-400 tracking-tight">
            {stats?.totalDeployments ?? '--'}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">
            Build updates detected
          </div>
        </div>

        <div className="glass-panel p-4 rounded-xl col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
            <span>Avg Latency</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tracking-tight">
            {stats?.avgLatency ? `${stats.avgLatency}ms` : '--'}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">
            Across all responsive servers
          </div>
        </div>
      </div>

      {/* Main Grid: Services on Left (8 cols), Recent Deployments on Right (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Service Cards List */}
        <div className="lg:col-span-8 space-y-4">
          {/* Search & Filter Toolbar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by service name, module, or URL..."
                className="w-full pl-10 pr-4 py-2.5 bg-gray-900/90 border border-gray-800 hover:border-gray-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none transition-all shadow-sm"
              />
            </div>

            <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
              {/* Module Filter Dropdown */}
              <div className="relative min-w-[155px]">
                <Filter className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={selectedModule}
                  onChange={(e) => setSelectedModule(e.target.value)}
                  className="w-full appearance-none pl-8 pr-8 py-2.5 bg-gray-900/90 border border-gray-800 hover:border-indigo-500/50 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-xl text-xs sm:text-sm font-medium text-gray-200 cursor-pointer focus:outline-none transition-all shadow-sm"
                >
                  <option value="all" className="bg-gray-900 text-gray-200 py-1">All Modules</option>
                  {modulesList.map((m) => (
                    <option key={m} value={m} className="bg-gray-900 text-gray-200 py-1">
                      {m.toUpperCase()}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Status Filter Dropdown */}
              <div className="relative min-w-[145px]">
                <Activity className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full appearance-none pl-8 pr-8 py-2.5 bg-gray-900/90 border border-gray-800 hover:border-indigo-500/50 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-xl text-xs sm:text-sm font-medium text-gray-200 cursor-pointer focus:outline-none transition-all shadow-sm"
                >
                  <option value="all" className="bg-gray-900 text-gray-200 py-1">All Status</option>
                  <option value="ok" className="bg-gray-900 text-emerald-400 py-1">Healthy (OK)</option>
                  <option value="error" className="bg-gray-900 text-rose-400 py-1">Error</option>
                  <option value="disabled" className="bg-gray-900 text-gray-400 py-1">Disabled</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Service Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {loading ? (
              <div className="col-span-2 py-16 text-center text-gray-500">
                <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                Loading monitored endpoints...
              </div>
            ) : filteredServices.length === 0 ? (
              <div className="col-span-2 py-12 text-center text-gray-500 glass-panel rounded-xl">
                No matching endpoints found for current filter.
              </div>
            ) : (
              filteredServices.map((service) => {
                const isHealthy = service.lastStatus === 'ok';
                const isError = service.lastStatus === 'error';
                return (
                  <div
                    key={service.serviceId}
                    className={`glass-panel p-4 rounded-xl glass-panel-hover relative overflow-hidden ${
                      !service.enabled ? 'opacity-50' : ''
                    }`}
                  >
                    {/* Status Top Strip */}
                    <div
                      className={`absolute top-0 left-0 right-0 h-1 ${
                        !service.enabled
                          ? 'bg-gray-700'
                          : isHealthy
                          ? 'bg-emerald-500'
                          : isError
                          ? 'bg-rose-500'
                          : 'bg-amber-500'
                      }`}
                    />

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-gray-100 text-sm">{service.name}</span>
                          {service.module && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wide uppercase bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                              {service.module}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-gray-500 font-mono truncate max-w-[240px] mt-0.5" title={service.url}>
                          {service.url}
                        </div>
                      </div>

                      {/* Health Indicator Badge */}
                      <div className="flex items-center gap-2">
                        {service.enabled ? (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                              isHealthy
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : isError
                                ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                : 'bg-gray-800 text-gray-400 border-gray-700'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isHealthy
                                  ? 'bg-emerald-400 animate-pulse'
                                  : isError
                                  ? 'bg-rose-400'
                                  : 'bg-gray-400'
                              }`}
                            />
                            {isHealthy ? 'Healthy' : isError ? 'Failing' : 'Unknown'}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-800 text-gray-500 border border-gray-700">
                            Paused
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Build Time Box */}
                    <div className="mt-3 p-2 rounded-lg bg-gray-900/80 border border-gray-800/80">
                      <div className="text-[10px] uppercase font-semibold tracking-wider text-gray-400 mb-0.5 flex items-center justify-between">
                        <span>Current BuildTime</span>
                        {service.totalDeployments > 0 && (
                          <span className="text-purple-400 font-medium">
                            {service.totalDeployments} deploy{service.totalDeployments > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-xs text-indigo-300 truncate font-semibold">
                        {service.lastBuildTime || 'Awaiting initial check'}
                      </div>
                    </div>

                    {/* Metadata Footer */}
                    <div className="mt-3 pt-2.5 border-t border-gray-800/60 flex items-center justify-between text-xs text-gray-400">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1" title="Last Response Latency">
                          <Zap className="w-3 h-3 text-amber-400" />
                          <span>{service.lastLatencyMs ? `${service.lastLatencyMs}ms` : '--'}</span>
                        </span>
                        <span className="flex items-center gap-1" title="Total Checks">
                          <Clock className="w-3 h-3 text-gray-500" />
                          <span>{service.totalChecks || 0}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {service.home && (
                          <a
                            href={service.home}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open Service Web Interface"
                            className="p-1 rounded text-gray-400 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {isAdmin && (
                          <button
                            onClick={() => handleToggleService(service.serviceId)}
                            title={service.enabled ? 'Pause Polling' : 'Resume Polling'}
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded border transition-colors ${
                              service.enabled
                                ? 'text-gray-400 border-gray-700 hover:border-gray-600'
                                : 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10'
                            }`}
                          >
                            {service.enabled ? 'Pause' : 'Resume'}
                          </button>
                        )}
                      </div>
                    </div>

                    {service.lastError && (
                      <div className="mt-2 text-[11px] text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-1 rounded truncate">
                        ⚠️ {service.lastError}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Live Deployment Feed */}
        <div className="lg:col-span-4 space-y-4">
          <div className="glass-panel p-4 rounded-xl border border-gray-800">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
              <div className="flex items-center gap-2">
                <Rocket className="w-4 h-4 text-purple-400" />
                <span className="font-bold text-white text-sm">Deployment Activity</span>
              </div>
              <span className="text-[11px] font-mono text-gray-400">Live Feed</span>
            </div>

            <div className="divide-y divide-gray-800/80 mt-2 max-h-[640px] overflow-y-auto pr-1">
              {recentDeployments.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-500">
                  No build updates detected yet. Active polling running in background.
                </div>
              ) : (
                recentDeployments.map((dep) => (
                  <div key={dep._id || dep.id} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-gray-200">
                        {dep.serviceName}
                        {dep.module && (
                          <span className="text-[10px] ml-1 text-gray-400 uppercase font-mono">
                            [{dep.module}]
                          </span>
                        )}
                      </span>
                      <span className="text-[10px] text-gray-500 font-mono">
                        {dep.formattedDetectedAt || new Date(dep.detectedAt).toLocaleTimeString()}
                      </span>
                    </div>

                    <div className="text-[11px] font-mono bg-gray-900/70 p-1.5 rounded border border-gray-800/70 space-y-0.5">
                      <div className="text-gray-500 line-through truncate text-[10px]">
                        Prev: {dep.previousBuildTime || 'Initial'}
                      </div>
                      <div className="text-emerald-400 font-bold truncate text-[11px]">
                        New: {dep.newBuildTime}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-gray-400">
                      <span>Latency: {dep.latencyMs}ms</span>
                      <span className={dep.webhookDelivered ? 'text-emerald-400' : 'text-gray-500'}>
                        {dep.webhookDelivered ? 'Chat Alert Delivered ✅' : 'No Webhook Sent'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
