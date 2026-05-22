'use client';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Shell } from '@/components/Shell';
import { api } from '@/lib/api';

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const inv = useQuery({ queryKey: ['invoice', id], queryFn: () => api<any>(`/invoices/${id}`) });

  const refresh = () => qc.invalidateQueries({ queryKey: ['invoice', id] });

  const [item, setItem] = useState({ description: '', quantity: 1, unitPrice: 0 });
  const addItem = useMutation({
    mutationFn: () => api(`/invoices/${id}/items`, { method: 'POST', body: JSON.stringify(item) }),
    onSuccess: () => { refresh(); setItem({ description: '', quantity: 1, unitPrice: 0 }); },
  });

  const issue = useMutation({
    mutationFn: () => api(`/invoices/${id}/issue`, { method: 'POST' }),
    onSuccess: refresh,
  });

  const [pay, setPay] = useState({ amount: 0, method: 'CASH' });
  const payMut = useMutation({
    mutationFn: () => api(`/invoices/${id}/payments`, { method: 'POST', body: JSON.stringify(pay) }),
    onSuccess: () => { refresh(); setPay({ amount: 0, method: 'CASH' }); },
  });

  if (inv.isLoading) return <Shell>Loading…</Shell>;
  const i = inv.data;
  if (!i) return <Shell>Not found.</Shell>;

  return (
    <Shell>
      <div className="flex items-baseline justify-between mb-4">
        <h1 className="text-2xl font-semibold">{i.number}</h1>
        <span className="badge bg-slate-200">{i.status}</span>
      </div>
      <div className="text-slate-600 mb-4">{i.patient.firstName} {i.patient.lastName} · {i.patient.mrn}</div>

      <section className="card mb-4">
        <h2 className="font-semibold mb-2">Line items</h2>
        <table className="w-full text-sm mb-3">
          <thead className="text-left text-xs uppercase text-slate-500">
            <tr><th>Description</th><th>Qty</th><th>Unit</th><th>Amount</th></tr>
          </thead>
          <tbody>
            {i.items.map((li: any) => (
              <tr key={li.id} className="border-t">
                <td className="py-1">{li.description}</td>
                <td>{Number(li.quantity)}</td>
                <td>{Number(li.unitPrice).toFixed(2)}</td>
                <td>{Number(li.amount).toFixed(2)}</td>
              </tr>
            ))}
            {i.items.length === 0 && <tr><td colSpan={4} className="text-slate-500 py-2">No items.</td></tr>}
          </tbody>
        </table>
        {i.status !== 'PAID' && i.status !== 'VOID' && (
          <div className="grid md:grid-cols-5 gap-2 items-end">
            <label className="block md:col-span-2">
              <span className="label">Description</span>
              <input className="input" value={item.description} onChange={(e) => setItem({ ...item, description: e.target.value })} />
            </label>
            <label className="block">
              <span className="label">Qty</span>
              <input type="number" className="input" value={item.quantity} onChange={(e) => setItem({ ...item, quantity: +e.target.value })} />
            </label>
            <label className="block">
              <span className="label">Unit price</span>
              <input type="number" className="input" value={item.unitPrice} onChange={(e) => setItem({ ...item, unitPrice: +e.target.value })} />
            </label>
            <button className="btn-primary" onClick={() => addItem.mutate()} disabled={!item.description || addItem.isPending}>Add</button>
          </div>
        )}
      </section>

      <section className="card mb-4 max-w-md">
        <div className="flex justify-between text-sm py-1"><span>Subtotal</span><span>{Number(i.subtotal).toFixed(2)}</span></div>
        <div className="flex justify-between text-sm py-1"><span>Tax</span><span>{Number(i.tax).toFixed(2)}</span></div>
        <div className="flex justify-between font-semibold py-1 border-t mt-1"><span>Total</span><span>{Number(i.total).toFixed(2)}</span></div>
        <div className="flex justify-between text-sm py-1"><span>Paid</span><span>{Number(i.amountPaid).toFixed(2)}</span></div>
        <div className="flex justify-between text-sm py-1 font-semibold"><span>Due</span><span>{(Number(i.total) - Number(i.amountPaid)).toFixed(2)}</span></div>
      </section>

      <div className="flex gap-2 mb-4">
        {i.status === 'DRAFT' && <button className="btn-primary" onClick={() => issue.mutate()} disabled={issue.isPending}>Issue invoice</button>}
      </div>

      {(i.status === 'ISSUED' || i.status === 'PARTIALLY_PAID') && (
        <section className="card max-w-lg">
          <h2 className="font-semibold mb-2">Record payment</h2>
          <div className="grid grid-cols-3 gap-2 items-end">
            <label className="block">
              <span className="label">Amount</span>
              <input type="number" className="input" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: +e.target.value })} />
            </label>
            <label className="block">
              <span className="label">Method</span>
              <select className="input" value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
                {['CASH','CARD','UPI','INSURANCE','BANK_TRANSFER'].map((m) => <option key={m}>{m}</option>)}
              </select>
            </label>
            <button className="btn-primary" onClick={() => payMut.mutate()} disabled={!pay.amount || payMut.isPending}>Record</button>
          </div>
        </section>
      )}

      {i.payments.length > 0 && (
        <section className="card mt-4">
          <h2 className="font-semibold mb-2">Payments</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500">
              <tr><th>Date</th><th>Amount</th><th>Method</th><th>Reference</th></tr>
            </thead>
            <tbody>
              {i.payments.map((p: any) => (
                <tr key={p.id} className="border-t">
                  <td className="py-1">{new Date(p.paidAt).toLocaleString()}</td>
                  <td>{Number(p.amount).toFixed(2)}</td>
                  <td>{p.method}</td>
                  <td>{p.reference ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </Shell>
  );
}
