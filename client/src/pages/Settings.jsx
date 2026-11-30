import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  Settings as SettingsIcon,
  Bell,
  Clock,
  Send,
  Users,
  Shield,
  ShieldAlert,
  Trash2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export function Settings() {
  const { user, isAdmin } = useAuth();
  const [webhookUrl, setWebhookUrl] = useState('');
  const [intervalSeconds, setIntervalSeconds] = useState(15);
  const [notifyOnStart, setNotifyOnStart] = useState(false);
  const [enabled, setEnabled] = useState(true);

  const [saving, setSaving] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [message, setMessage] = useState(null);
  const [usersList, setUsersList] = useState([]);

  const fetchSettings = async () => {
    if (!isAdmin) return;
    try {
      const res = await api.get('/settings');
      if (res.data.success && res.data.settings) {
        setWebhookUrl(res.data.settings.webhookUrl || '');
        setIntervalSeconds(res.data.settings.intervalSeconds || 15);
        setNotifyOnStart(res.data.settings.notifyOnStart || false);
        setEnabled(res.data.settings.enabled !== false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchUsers = async () => {
    if (!isAdmin) return;
    try {
      const res = await api.get('/auth/users');
      if (res.data.success) {
        setUsersList(res.data.users);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchSettings();
      fetchUsers();
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="glass-panel p-8 rounded-2xl border border-gray-800 text-center max-w-md mx-auto my-12">
        <ShieldAlert className="w-12 h-12 text-rose-400 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-white mb-2">Access Restricted</h2>
        <p className="text-sm text-gray-400 mb-6">
          Viewing or modifying system settings and webhook tokens requires Administrator permissions.
        </p>
        <Link
          to="/"
          className="inline-block px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    setMessage(null);
    try {
      const res = await api.put('/settings', {
        webhookUrl,
        intervalSeconds,
        notifyOnStart,
        enabled
      });
      if (res.data.success) {
        setMessage({ type: 'success', text: 'Settings updated and monitor restarted successfully.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  const handleTestWebhook = async () => {
    if (!isAdmin) return;
    setTestingWebhook(true);
    setMessage(null);
    try {
      const res = await api.post('/settings/test-webhook', { webhookUrl });
      if (res.data.success) {
        setMessage({ type: 'success', text: 'Google Chat alert delivered successfully! Check your space.' });
      } else {
        setMessage({ type: 'error', text: res.data.error || 'Failed to deliver webhook alert.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Error executing webhook test.' });
    } finally {
      setTestingWebhook(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.put(`/auth/users/${userId}/role`, { role: newRole });
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating user role');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this user?')) return;
    try {
      await api.delete(`/auth/users/${userId}`);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting user');
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="pb-2 border-b border-gray-800">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-indigo-400" />
          <span>System & Notification Settings</span>
        </h1>
        <p className="text-gray-400 text-xs sm:text-sm mt-0.5">
          Configure Google Chat webhook cards, background polling interval, and user permissions.
        </p>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl border text-sm flex items-center gap-2 ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      {/* Configuration Card */}
      <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-6">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Bell className="w-5 h-5 text-indigo-400" />
          <span>Google Chat Notifications</span>
        </h2>

        <form onSubmit={handleSaveSettings} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-1.5">
              Incoming Webhook URL
            </label>
            <input
              type="url"
              disabled={!isAdmin}
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://chat.googleapis.com/v1/spaces/.../messages?key=...&token=..."
              className="w-full px-3.5 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white font-mono placeholder-gray-600 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
            />
            <p className="text-[11px] text-gray-500 mt-1">
              Google Chat Cards v2 rich alerts with button links are sent to this webhook upon deployment detection.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-1.5">
                Polling Interval (Seconds)
              </label>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-500" />
                <input
                  type="number"
                  min="5"
                  max="3600"
                  disabled={!isAdmin}
                  value={intervalSeconds}
                  onChange={(e) => setIntervalSeconds(e.target.value)}
                  className="w-full px-3.5 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                />
              </div>
            </div>

            <div className="flex flex-col justify-end gap-2">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="notifyStart"
                  disabled={!isAdmin}
                  checked={notifyOnStart}
                  onChange={(e) => setNotifyOnStart(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 bg-gray-900 border-gray-700"
                />
                <label htmlFor="notifyStart" className="text-xs text-gray-300">
                  Notify space on monitor startup
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="engineEnabled"
                  disabled={!isAdmin}
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 bg-gray-900 border-gray-700"
                />
                <label htmlFor="engineEnabled" className="text-xs text-gray-300">
                  Enable active background polling loop
                </label>
              </div>
            </div>
          </div>

          {isAdmin && (
            <div className="pt-4 border-t border-gray-800 flex items-center justify-between">
              <button
                type="button"
                onClick={handleTestWebhook}
                disabled={testingWebhook || !webhookUrl}
                className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-50 border border-gray-700"
              >
                <Send className="w-3.5 h-3.5 text-indigo-400" />
                {testingWebhook ? 'Sending Card...' : 'Send Test Alert'}
              </button>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/30 transition-all disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          )}
        </form>
      </div>

      {/* User Management Section (Admin Only) */}
      {isAdmin && (
        <div className="glass-panel p-6 rounded-2xl border border-gray-800 space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            <span>User Authorization & Access Control</span>
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="bg-gray-900 text-gray-400 uppercase tracking-wider border-b border-gray-800">
                <tr>
                  <th className="py-2.5 px-3">Name</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {usersList.map((u) => (
                  <tr key={u._id} className="hover:bg-gray-800/30">
                    <td className="py-2.5 px-3 font-semibold text-white">{u.name}</td>
                    <td className="py-2.5 px-3 font-mono text-gray-400">{u.email}</td>
                    <td className="py-2.5 px-3">
                      <select
                        value={u.role}
                        disabled={String(u._id) === String(user?.id)}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        className="bg-gray-900 border border-gray-700 rounded px-2 py-1 text-xs text-gray-300 focus:outline-none disabled:opacity-50"
                      >
                        <option value="admin">Admin</option>
                        <option value="viewer">Viewer</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {String(u._id) !== String(user?.id) && (
                        <button
                          onClick={() => handleDeleteUser(u._id)}
                          className="p-1 text-gray-500 hover:text-rose-400 transition-colors"
                          title="Delete User"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
