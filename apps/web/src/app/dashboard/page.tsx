'use client';
import { useQuery } from '@tanstack/react-query';
import { Shell } from '@/components/Shell';
import { api } from '@/lib/api';

export default function Dashboard() {
  const patients = useQuery({ queryKey: ['patients'], queryFn: () => api<unknown[]>('/patients?take=1000') });
  const queue = useQuery({ queryKey: ['opd'], queryFn: () => api<unknown[]>('/opd-queue') });
  const board = useQuery({ queryKey: ['board'], queryFn: () => api<any[]>('/wards/board') });
  const invoices = useQuery({ queryKey: ['invoices'], queryFn: () => api<any[]>('/invoices?status=ISSUED') });

  const beds = board.data?.flatMap((w) => w.beds) ?? [];
  const occupied = beds.filter((b: any) => b.status === 'OCCUPIED').length;
  const total = beds.length;

  return (
    <Shell>
      <h1 className="text-2xl font-semibold mb-4">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Stat label="Patients" value={patients.data?.length ?? '—'} />
        <Stat label="OPD queue (today)" value={queue.data?.length ?? '—'} />
        <Stat label="Bed occupancy" value={total ? `${occupied}/${total}` : '—'} />
        <Stat label="Open invoices" value={invoices.data?.length ?? '—'} />
      </div>
    </Shell>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="card">
      <div className="text-xs uppercase text-slate-500">{label}</div>
      <div className="text-3xl font-semibold mt-2">{value}</div>
    </div>
  );
}
