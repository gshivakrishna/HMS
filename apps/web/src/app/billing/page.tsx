'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Shell } from '@/components/Shell';
import { api } from '@/lib/api';

export default function BillingPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const invoices = useQuery({
    queryKey: ['invoices', status],
    queryFn: () => api<any[]>(`/invoices${status ? `?status=${status}` : ''}`),
  });
  const patients = useQuery({ queryKey: ['patients-all'], queryFn: () => api<any[]>('/patients?take=1000') });

  const [patientId, setPatientId] = useState('');
  const create = useMutation({
    mutationFn: () => api<any>('/invoices', { method: 'POST', body: JSON.stringify({ patientId }) }),
    onSuccess: () => {
      setPatientId('');
      qc.invalidateQueries({ queryKey: ['invoices'] });
    },
  });

  return (
    <Shell>
      <h1 className="text-2xl font-semibold mb-4">Billing</h1>

      <div className="card mb-4 flex gap-3 items-end">
        <label className="block flex-1">
          <span className="label">Patient</span>
          <select className="input" value={patientId} onChange={(e) => setPatientId(e.target.value)}>
            <option value="">Select…</option>
            {patients.data?.map((p) => <option key={p.id} value={p.id}>{p.mrn} — {p.firstName} {p.lastName}</option>)}
          </select>
        </label>
        <button className="btn-primary" disabled={!patientId || create.isPending} onClick={() => create.mutate()}>
          {create.isPending ? 'Creating…' : 'New invoice'}
        </button>
      </div>

      <div className="mb-3 flex gap-2 text-sm">
        {['', 'DRAFT', 'ISSUED', 'PARTIALLY_PAID', 'PAID'].map((s) => (
          <button key={s} className={status === s ? 'btn-primary' : 'btn-secondary'} onClick={() => setStatus(s)}>
            {s || 'All'}
          </button>
        ))}
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-xs uppercase">
            <tr><th className="p-2">Number</th><th>Patient</th><th>Total</th><th>Paid</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {invoices.data?.map((inv) => (
              <tr key={inv.id} className="border-t">
                <td className="p-2">{inv.number}</td>
                <td>{inv.patient.firstName} {inv.patient.lastName} <span className="text-slate-500">({inv.patient.mrn})</span></td>
                <td>{Number(inv.total).toFixed(2)}</td>
                <td>{Number(inv.amountPaid).toFixed(2)}</td>
                <td><span className="badge bg-slate-200">{inv.status}</span></td>
                <td><Link className="text-brand" href={`/billing/${inv.id}`}>Open</Link></td>
              </tr>
            ))}
            {invoices.data?.length === 0 && <tr><td colSpan={6} className="p-3 text-slate-500">No invoices.</td></tr>}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}
