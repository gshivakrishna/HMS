'use client';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Shell } from '@/components/Shell';
import { api } from '@/lib/api';

export default function PatientDetail() {
  const { id } = useParams<{ id: string }>();
  const patient = useQuery({ queryKey: ['patient', id], queryFn: () => api<any>(`/patients/${id}`) });
  const encounters = useQuery({
    queryKey: ['encounters', id],
    queryFn: () => api<any[]>(`/encounters?patientId=${id}`),
  });

  if (patient.isLoading) return <Shell>Loading…</Shell>;
  const p = patient.data;
  if (!p) return <Shell>Not found.</Shell>;

  return (
    <Shell>
      <h1 className="text-2xl font-semibold">{p.firstName} {p.lastName}</h1>
      <div className="text-slate-500 mb-4">{p.mrn} · {p.gender} · DOB {new Date(p.dateOfBirth).toLocaleDateString()}</div>

      <div className="grid md:grid-cols-2 gap-4">
        <section className="card">
          <h2 className="font-semibold mb-2">Demographics</h2>
          <Row k="Phone" v={p.phone ?? '—'} />
          <Row k="Email" v={p.email ?? '—'} />
          <Row k="Address" v={p.address ?? '—'} />
          <Row k="Blood group" v={p.bloodGroup ?? '—'} />
          <Row k="Emergency" v={p.emergencyContactName ? `${p.emergencyContactName} (${p.emergencyContactPhone ?? ''})` : '—'} />
        </section>

        <section className="card">
          <h2 className="font-semibold mb-2">Allergies</h2>
          {p.allergies?.length ? (
            <ul className="space-y-1 text-sm">
              {p.allergies.map((a: any) => (
                <li key={a.id} className="flex justify-between">
                  <span>{a.substance}{a.reaction ? ` — ${a.reaction}` : ''}</span>
                  <span className="text-slate-500">{a.severity ?? ''}</span>
                </li>
              ))}
            </ul>
          ) : <div className="text-slate-500">None recorded.</div>}
        </section>

        <section className="card md:col-span-2">
          <h2 className="font-semibold mb-2">Encounters</h2>
          {encounters.data?.length ? (
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-slate-500">
                <tr><th className="py-1">Date</th><th>Doctor</th><th>Diagnosis</th></tr>
              </thead>
              <tbody>
                {encounters.data.map((e: any) => (
                  <tr key={e.id} className="border-t">
                    <td className="py-1">{new Date(e.startedAt).toLocaleString()}</td>
                    <td>Dr. {e.doctor?.user?.lastName}</td>
                    <td>{e.diagnosis ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="text-slate-500">No encounters yet.</div>}
        </section>
      </div>
    </Shell>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex text-sm py-1"><span className="w-32 text-slate-500">{k}</span><span>{v}</span></div>;
}
