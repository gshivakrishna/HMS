'use client';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Shell } from '@/components/Shell';
import { api } from '@/lib/api';
import { useNamespaceSocket } from '@/lib/socket';

interface QueueItem {
  id: string;
  status: string;
  tokenNumber: number | null;
  scheduledAt: string;
  patient: { firstName: string; lastName: string; mrn: string };
  doctor: { id: string; user: { firstName: string; lastName: string }; specialty: string };
}

export default function OpdQueuePage() {
  const qc = useQueryClient();
  const [live, setLive] = useState(true);
  const queue = useQuery({ queryKey: ['opd-queue'], queryFn: () => api<QueueItem[]>('/opd-queue') });

  useNamespaceSocket('/ws/opd', (socket) => {
    socket.on('queue:updated', () => qc.invalidateQueries({ queryKey: ['opd-queue'] }));
  }, []);

  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => qc.invalidateQueries({ queryKey: ['opd-queue'] }), 15_000);
    return () => clearInterval(t);
  }, [live, qc]);

  const grouped = (queue.data ?? []).reduce<Record<string, QueueItem[]>>((acc, q) => {
    const k = q.doctor.id;
    (acc[k] ??= []).push(q);
    return acc;
  }, {});

  return (
    <Shell>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold">OPD Queue — Live</h1>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} />
          Auto-refresh
        </label>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(grouped).map(([doctorId, items]) => (
          <div key={doctorId} className="card">
            <div className="font-semibold mb-3">
              Dr. {items[0].doctor.user.firstName} {items[0].doctor.user.lastName}
              <span className="text-slate-500 text-xs ml-2">{items[0].doctor.specialty}</span>
            </div>
            <ul className="space-y-2">
              {items.map((q) => (
                <li key={q.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <span className="badge bg-brand text-white w-8 justify-center">
                      {q.tokenNumber ?? '–'}
                    </span>
                    <div>
                      <div>{q.patient.firstName} {q.patient.lastName}</div>
                      <div className="text-xs text-slate-500">{q.patient.mrn}</div>
                    </div>
                  </div>
                  <StatusPill status={q.status} />
                </li>
              ))}
            </ul>
          </div>
        ))}
        {queue.data?.length === 0 && <div className="card text-slate-500">Queue is empty.</div>}
      </div>
    </Shell>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    SCHEDULED: 'bg-slate-200',
    CHECKED_IN: 'bg-amber-200',
    IN_CONSULTATION: 'bg-emerald-200',
  };
  return <span className={`badge ${map[status] ?? 'bg-slate-200'}`}>{status}</span>;
}
