'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Shell } from '@/components/Shell';
import { api } from '@/lib/api';

interface Patient {
  id: string;
  mrn: string;
  firstName: string;
  lastName: string;
  gender: string;
  dateOfBirth: string;
  phone?: string;
}

export default function PatientsPage() {
  const [q, setQ] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['patients', q],
    queryFn: () => api<Patient[]>(`/patients?q=${encodeURIComponent(q)}`),
  });

  return (
    <Shell>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold">Patients</h1>
        <Link href="/patients/new" className="btn-primary">+ New patient</Link>
      </div>
      <input
        className="input mb-3 max-w-md"
        placeholder="Search by name, MRN, phone…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="card overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left">
            <tr>
              <Th>MRN</Th><Th>Name</Th><Th>Gender</Th><Th>DOB</Th><Th>Phone</Th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={5} className="p-4 text-slate-500">Loading…</td></tr>}
            {data?.map((p) => (
              <tr key={p.id} className="border-t hover:bg-slate-50">
                <td className="px-3 py-2"><Link href={`/patients/${p.id}`} className="text-brand">{p.mrn}</Link></td>
                <td className="px-3 py-2">{p.firstName} {p.lastName}</td>
                <td className="px-3 py-2">{p.gender}</td>
                <td className="px-3 py-2">{new Date(p.dateOfBirth).toLocaleDateString()}</td>
                <td className="px-3 py-2">{p.phone ?? '—'}</td>
              </tr>
            ))}
            {data && data.length === 0 && (
              <tr><td colSpan={5} className="p-4 text-slate-500">No patients found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="px-3 py-2 text-xs uppercase tracking-wide text-slate-600">{children}</th>;
}
