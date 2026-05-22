'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Shell } from '@/components/Shell';
import { api } from '@/lib/api';
import { useNamespaceSocket } from '@/lib/socket';
import clsx from 'clsx';
import { useState } from 'react';

interface Bed {
  id: string;
  number: string;
  status: 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'CLEANING' | 'MAINTENANCE';
  currentPatient: { id: string; mrn: string; firstName: string; lastName: string } | null;
  admittedAt: string | null;
}
interface Ward {
  id: string;
  name: string;
  floor: number;
  category: string;
  beds: Bed[];
  stats: { total: number; available: number; occupied: number };
}

export default function WardsPage() {
  const qc = useQueryClient();
  const board = useQuery({ queryKey: ['board'], queryFn: () => api<Ward[]>('/wards/board') });
  const patients = useQuery({ queryKey: ['patients-all'], queryFn: () => api<any[]>('/patients?take=1000') });

  useNamespaceSocket('/ws/wards', (socket) => {
    socket.on('board:updated', () => qc.invalidateQueries({ queryKey: ['board'] }));
  }, []);

  const [admitFor, setAdmitFor] = useState<Bed | null>(null);
  const [patientId, setPatientId] = useState('');

  const admit = useMutation({
    mutationFn: (body: any) => api('/admissions', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['board'] });
      setAdmitFor(null);
      setPatientId('');
    },
  });

  const discharge = useMutation({
    mutationFn: (admissionId: string) => api(`/admissions/${admissionId}/discharge`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['board'] }),
  });

  const setStatus = useMutation({
    mutationFn: ({ bedId, status }: { bedId: string; status: string }) =>
      api(`/beds/${bedId}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['board'] }),
  });

  return (
    <Shell>
      <h1 className="text-2xl font-semibold mb-4">Ward Board — Live</h1>

      <div className="space-y-6">
        {board.data?.map((w) => (
          <section key={w.id}>
            <div className="flex items-baseline justify-between mb-2">
              <h2 className="font-semibold">{w.name} <span className="text-slate-500 text-sm">· Floor {w.floor} · {w.category}</span></h2>
              <div className="text-sm text-slate-600">
                <span className="font-medium">{w.stats.available}</span> available / <span>{w.stats.total}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {w.beds.map((b) => (
                <div key={b.id} className={clsx('rounded-lg p-3 border', bedColor(b.status))}>
                  <div className="font-semibold">{b.number}</div>
                  <div className="text-xs uppercase tracking-wide">{b.status}</div>
                  {b.currentPatient && (
                    <div className="text-sm mt-2">
                      <div className="font-medium">{b.currentPatient.firstName} {b.currentPatient.lastName}</div>
                      <div className="text-xs text-slate-700">{b.currentPatient.mrn}</div>
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1">
                    {b.status === 'AVAILABLE' && (
                      <button className="btn-primary text-xs px-2 py-1" onClick={() => setAdmitFor(b)}>Admit</button>
                    )}
                    {b.status === 'OCCUPIED' && (
                      <DischargeButton bedId={b.id} onDischarge={() => {/* admissionId lookup via board API would be cleaner */}} />
                    )}
                    {b.status === 'CLEANING' && (
                      <button className="btn-secondary text-xs px-2 py-1" onClick={() => setStatus.mutate({ bedId: b.id, status: 'AVAILABLE' })}>Mark clean</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {admitFor && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
          <div className="card w-96">
            <h3 className="font-semibold mb-3">Admit to bed {admitFor.number}</h3>
            <label className="label">Patient</label>
            <select className="input mb-3" value={patientId} onChange={(e) => setPatientId(e.target.value)}>
              <option value="">Select…</option>
              {patients.data?.map((p) => (
                <option key={p.id} value={p.id}>{p.mrn} — {p.firstName} {p.lastName}</option>
              ))}
            </select>
            {admit.isError && <div className="text-red-600 text-sm">{(admit.error as Error).message}</div>}
            <div className="flex justify-end gap-2">
              <button className="btn-secondary" onClick={() => setAdmitFor(null)}>Cancel</button>
              <button className="btn-primary" disabled={!patientId || admit.isPending} onClick={() => admit.mutate({ patientId, bedId: admitFor.id })}>
                {admit.isPending ? 'Admitting…' : 'Admit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}

function DischargeButton({ bedId }: { bedId: string; onDischarge?: () => void }) {
  const qc = useQueryClient();
  const active = useQuery({
    queryKey: ['active-admission', bedId],
    queryFn: async () => {
      const all = await api<any[]>('/admissions?active=true');
      return all.find((a) => a.bedId === bedId) ?? null;
    },
  });
  const discharge = useMutation({
    mutationFn: () => api(`/admissions/${active.data!.id}/discharge`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['board'] }),
  });
  return (
    <button
      className="btn-danger text-xs px-2 py-1"
      disabled={!active.data || discharge.isPending}
      onClick={() => discharge.mutate()}
    >
      {discharge.isPending ? '…' : 'Discharge'}
    </button>
  );
}

function bedColor(status: Bed['status']) {
  switch (status) {
    case 'AVAILABLE': return 'bg-emerald-50 border-emerald-300';
    case 'OCCUPIED': return 'bg-red-50 border-red-300';
    case 'RESERVED': return 'bg-amber-50 border-amber-300';
    case 'CLEANING': return 'bg-blue-50 border-blue-300';
    case 'MAINTENANCE': return 'bg-slate-100 border-slate-400';
  }
}
