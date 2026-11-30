import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { History, Rocket, CheckCircle2, AlertTriangle, ArrowRight, Filter } from 'lucide-react';

export function Deployments() {
  const [deployments, setDeployments] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchDeployments = async (p = 1) => {
    setLoading(true);
    try {
      const res = await api.get(`/history?page=${p}&limit=15`);
      if (res.data.success) {
        setDeployments(res.data.deployments);
        setTotal(res.data.total);
        setPage(res.data.page);
        setPages(res.data.pages);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeployments(page);
  }, [page]);

  return (
    <div className="space-y-6">
      <div className="pb-2 border-b border-gray-800">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <History className="w-6 h-6 text-purple-400" />
          <span>Deployment History & Build Audit Log</span>
        </h1>
        <p className="text-gray-400 text-xs sm:text-sm mt-0.5">
          Comprehensive log of all detected version updates, old vs new build times, and alert notifications.
        </p>
      </div>

      <div className="glass-panel rounded-xl overflow-hidden border border-gray-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-gray-900/90 text-xs uppercase tracking-wider text-gray-400 border-b border-gray-800">
              <tr>
                <th className="py-3 px-4">Service & Module</th>
                <th className="py-3 px-4">Previous BuildTime</th>
                <th className="py-3 px-4">New BuildTime</th>
                <th className="py-3 px-4">Response Time</th>
                <th className="py-3 px-4">Google Chat Alert</th>
                <th className="py-3 px-4">Detected At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/80">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-500">
                    Loading deployment history...
                  </td>
                </tr>
              ) : deployments.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-gray-500">
                    <Rocket className="w-8 h-8 mx-auto mb-2 text-gray-600" />
                    No deployments recorded yet.
                  </td>
                </tr>
              ) : (
                deployments.map((d) => (
                  <tr key={d._id} className="hover:bg-gray-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">{d.serviceName}</div>
                      {d.module && (
                        <span className="text-[10px] font-mono uppercase text-indigo-400">
                          {d.module}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-gray-400 line-through">
                      {d.previousBuildTime || 'Initial'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-emerald-400 font-semibold">
                      {d.newBuildTime}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-gray-400">
                      {d.latencyMs}ms
                    </td>
                    <td className="py-3 px-4">
                      {d.webhookDelivered ? (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Delivered
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                          <AlertTriangle className="w-3.5 h-3.5 text-gray-500" /> Not Sent
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-gray-400 font-mono">
                      {d.formattedDetectedAt || new Date(d.detectedAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {pages > 1 && (
          <div className="p-3 bg-gray-900/60 border-t border-gray-800 flex items-center justify-between text-xs text-gray-400">
            <div>
              Showing page {page} of {pages} ({total} total deployments)
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded bg-gray-800 hover:bg-gray-700 disabled:opacity-40 transition-colors"
              >
                Previous
              </button>
              <button
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                className="px-3 py-1 rounded bg-gray-800 hover:bg-gray-700 disabled:opacity-40 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
