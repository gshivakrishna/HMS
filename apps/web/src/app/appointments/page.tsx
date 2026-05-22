'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Shell } from '@/components/Shell';
import { api } from '@/lib/api';

export default function AppointmentsPage() {
  const qc = useQueryClient();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [doctorId, setDoctorId] = useState<string>('');

  const doctors = useQuery({ queryKey: ['doctors'], queryFn: () => api<any[]>('/doctors') });
  const patients = useQuery({ queryKey: ['patients-all'], queryFn: () => api<any[]>('/patients?take=1000') });
  const list = useQuery({
    queryKey: ['appointments', date, doctorId],
    queryFn: () => api<any[]>(`/appointments?date=${date}${doctorId ? `&doctorId=${doctorId}` : ''}`),
  });

  const create = useMutation({
    mutationFn: (body: any) => api('/appointments', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['appointments'] }),
  });

  const [form, setForm] = useState({ patientId: '', doctorId: '', time: '10:00', reason: '' });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const [hh, mm] = form.time.split(':').map(Number);
    const scheduledAt = new Date(date);
    scheduledAt.setHours(hh, mm, 0, 0);
    create.mutate({
      patientId: form.patientId,
      doctorId: form.doctorId,
      scheduledAt: scheduledAt.toISOString(),
      reason: form.reason || undefined,
    });
  }

  return (
    <Shell>
      <h1 className="text-2xl font-semibold mb-4">Appointments</h1>

      <div className="grid md:grid-cols-3 gap-4 mb-4">
        <label className="block">
          <span className="label">Date</span>
          <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="block">
          <span className="label">Doctor (filter)</span>
          <select className="input" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
            <option value="">All</option>
            {doctors.data?.map((d) => (
              <option key={d.id} value={d.id}>Dr. {d.user.firstName} {d.user.lastName} — {d.specialty}</option>
            ))}
          </select>
        </label>
      </div>

      <form onSubmit={submit} className="card mb-4 grid md:grid-cols-5 gap-3 items-end">
        <label className="block md:col-span-2">
          <span className="label">Patient</span>
          <select className="input" required value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}>
            <option value="">Select…</option>
            {patients.data?.map((p) => <option key={p.id} value={p.id}>{p.mrn} — {p.firstName} {p.lastName}</option>)}
          </select>
        </label>
        <label className="block md:col-span-2">
          <span className="label">Doctor</span>
          <select className="input" required value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
            <option value="">Select…</option>
            {doctors.data?.map((d) => <option key={d.id} value={d.id}>Dr. {d.user.lastName}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="label">Time</span>
          <input type="time" className="input" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
        </label>
        <label className="block md:col-span-4">
          <span className="label">Reason</span>
          <input className="input" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        </label>
        <button className="btn-primary" disabled={create.isPending}>{create.isPending ? 'Booking…' : 'Book'}</button>
      </form>

      <div className="card overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-xs uppercase">
            <tr><th className="p-2">Time</th><th>Patient</th><th>Doctor</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {list.data?.map((a) => (
              <tr key={a.id} className="border-t">
                <td className="p-2">{new Date(a.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                <td>{a.patient.firstName} {a.patient.lastName} ({a.patient.mrn})</td>
                <td>Dr. {a.doctor.user.lastName}</td>
                <td><span className="badge bg-slate-200">{a.status}</span></td>
                <td className="space-x-1">
                  <ActionButtons appt={a} onChange={() => qc.invalidateQueries({ queryKey: ['appointments'] })} />
                </td>
              </tr>
            ))}
            {list.data?.length === 0 && <tr><td colSpan={5} className="p-3 text-slate-500">No appointments.</td></tr>}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}

function ActionButtons({ appt, onChange }: { appt: any; onChange: () => void }) {
  const transition = useMutation({
    mutationFn: (action: string) => api(`/appointments/${appt.id}/${action}`, { method: 'POST' }),
    onSuccess: onChange,
  });
  const s = appt.status;
  return (
    <>
      {s === 'SCHEDULED' && <button className="btn-secondary text-xs" onClick={() => transition.mutate('check-in')}>Check in</button>}
      {s === 'CHECKED_IN' && <button className="btn-secondary text-xs" onClick={() => transition.mutate('start')}>Start</button>}
      {s === 'IN_CONSULTATION' && <button className="btn-secondary text-xs" onClick={() => transition.mutate('complete')}>Complete</button>}
      {(s === 'SCHEDULED' || s === 'CHECKED_IN') && <button className="btn-danger text-xs" onClick={() => transition.mutate('cancel')}>Cancel</button>}
    </>
  );
}
