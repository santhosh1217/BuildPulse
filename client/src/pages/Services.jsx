import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  Layers,
  Plus,
  Trash2,
  Edit2,
  ExternalLink,
  Search,
  Check,
  X,
  AlertCircle
} from 'lucide-react';

export function Services() {
  const { isAdmin } = useAuth();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [error, setError] = useState('');

  // Form fields
  const [serviceId, setServiceId] = useState('');
  const [name, setName] = useState('');
  const [module, setModule] = useState('');
  const [url, setUrl] = useState('');
  const [home, setHome] = useState('');
  const [enabled, setEnabled] = useState(true);

  const fetchServices = async () => {
    try {
      const res = await api.get('/services');
      if (res.data.success) {
        setServices(res.data.services);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const openAddModal = () => {
    setEditingService(null);
    setServiceId('');
    setName('');
    setModule('');
    setUrl('');
    setHome('');
    setEnabled(true);
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (s) => {
    setEditingService(s);
    setServiceId(s.serviceId);
    setName(s.name);
    setModule(s.module || '');
    setUrl(s.url);
    setHome(s.home || '');
    setEnabled(s.enabled);
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingService) {
        await api.put(`/services/${editingService.serviceId}`, {
          name,
          module,
          url,
          home,
          enabled
        });
      } else {
        await api.post('/services', {
          serviceId,
          name,
          module,
          url,
          home,
          enabled
        });
      }
      setModalOpen(false);
      fetchServices();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save service.');
    }
  };

  const handleDelete = async (sId) => {
    if (!window.confirm(`Are you sure you want to delete service "${sId}"?`)) return;
    try {
      await api.delete(`/services/${sId}`);
      fetchServices();
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting service');
    }
  };

  const handleToggle = async (sId) => {
    try {
      await api.patch(`/services/${sId}/toggle`);
      fetchServices();
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = services.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.serviceId.toLowerCase().includes(search.toLowerCase()) ||
      (s.module && s.module.toLowerCase().includes(search.toLowerCase())) ||
      s.url.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-gray-800">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Layers className="w-6 h-6 text-indigo-400" />
            <span>Monitored Microservices</span>
          </h1>
          <p className="text-gray-400 text-xs sm:text-sm mt-0.5">
            Configure health URLs, modules, UI redirects, and polling status.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={openAddModal}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2 transition-all shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4" />
            Add New Service
          </button>
        )}
      </div>

      {/* Search Input */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter microservices..."
          className="w-full pl-9 pr-4 py-2 bg-gray-900/80 border border-gray-800 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      {/* Services Table */}
      <div className="glass-panel rounded-xl overflow-hidden border border-gray-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-gray-900/90 text-xs uppercase tracking-wider text-gray-400 border-b border-gray-800">
              <tr>
                <th className="py-3 px-4">Service & ID</th>
                <th className="py-3 px-4">Module</th>
                <th className="py-3 px-4">Monitored URL</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Current BuildTime</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/80">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-500">
                    Loading services...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-500">
                    No services found matching search query.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.serviceId} className="hover:bg-gray-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">{s.name}</div>
                      <div className="text-xs font-mono text-gray-500">{s.serviceId}</div>
                    </td>
                    <td className="py-3 px-4">
                      {s.module ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                          {s.module}
                        </span>
                      ) : (
                        <span className="text-gray-600 text-xs">--</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs text-gray-400 truncate max-w-xs" title={s.url}>
                        {s.url}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${
                          !s.enabled
                            ? 'bg-gray-800 text-gray-500 border border-gray-700'
                            : s.lastStatus === 'ok'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            !s.enabled ? 'bg-gray-500' : s.lastStatus === 'ok' ? 'bg-emerald-400' : 'bg-rose-400'
                          }`}
                        />
                        {s.enabled ? (s.lastStatus === 'ok' ? 'Healthy' : 'Error') : 'Disabled'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs text-indigo-300 truncate max-w-xs">
                        {s.lastBuildTime || '--'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {s.home && (
                          <a
                            href={s.home}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-gray-400 hover:text-indigo-400 hover:bg-gray-800 rounded transition-colors"
                            title="Open UI"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}

                        {isAdmin && (
                          <>
                            <button
                              onClick={() => handleToggle(s.serviceId)}
                              title={s.enabled ? 'Disable' : 'Enable'}
                              className={`p-1.5 rounded transition-colors ${
                                s.enabled ? 'text-gray-400 hover:text-amber-400' : 'text-indigo-400 hover:text-indigo-300'
                              }`}
                            >
                              {s.enabled ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                            </button>
                            <button
                              onClick={() => openEditModal(s)}
                              className="p-1.5 text-gray-400 hover:text-indigo-400 hover:bg-gray-800 rounded transition-colors"
                              title="Edit"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(s.serviceId)}
                              className="p-1.5 text-gray-400 hover:text-rose-400 hover:bg-gray-800 rounded transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for Add / Edit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-lg p-6 rounded-2xl shadow-2xl border border-gray-800 relative">
            <h2 className="text-xl font-bold text-white mb-4">
              {editingService ? `Edit Service: ${editingService.name}` : 'Add New Microservice'}
            </h2>

            {error && (
              <div className="mb-4 p-3 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 uppercase mb-1">
                  Service ID (Unique Slug)
                </label>
                <input
                  type="text"
                  required
                  disabled={!!editingService}
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  placeholder="e.g. regulation-dote-arts"
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 uppercase mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Dote-Arts"
                    className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 uppercase mb-1">
                    Module Group
                  </label>
                  <input
                    type="text"
                    value={module}
                    onChange={(e) => setModule(e.target.value)}
                    placeholder="e.g. regulation, exams"
                    className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 uppercase mb-1">
                  Health Endpoint URL
                </label>
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://gacbe.tnedu.in/regulation/health"
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 uppercase mb-1">
                  Frontend UI URL (Optional)
                </label>
                <input
                  type="url"
                  value={home}
                  onChange={(e) => setHome(e.target.value)}
                  placeholder="https://gacbe.tnedu.in/regulation-ui"
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="enabledCheck"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 bg-gray-900 border-gray-700 focus:ring-0"
                />
                <label htmlFor="enabledCheck" className="text-sm text-gray-300 font-medium">
                  Enable active health & build monitoring
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors shadow-md shadow-indigo-600/30"
                >
                  Save Service
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
