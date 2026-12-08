"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Product = { id: string; name: string; offer?: string; facts: string[] };

export default function ProductsPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const load = () => api<Product[]>("/products").then(setItems).catch(() => setError("Chưa kết nối được API (npm run dev:api)"));
  useEffect(() => { void load(); }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    await api("/products", { method: "POST", body: JSON.stringify({ name, facts: [] }) });
    setName("");
    await load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Sản phẩm</h1>
      <form onSubmit={add} className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Tên sản phẩm" className="flex-1 rounded border bg-white p-2" />
        <button className="rounded bg-slate-900 px-4 text-white">Thêm</button>
      </form>
      {error && <p className="text-red-600">{error}</p>}
      <ul className="divide-y rounded border bg-white">
        {items.map((p) => <li key={p.id} className="p-3">{p.name}</li>)}
      </ul>
    </div>
  );
}
