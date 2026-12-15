import { MessageCircle } from "lucide-react";

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-950 via-ink to-slate-950 px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-panel/90 p-8 shadow-2xl shadow-black/30 backdrop-blur">
        <div className="mb-7 flex items-center justify-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent text-white"><MessageCircle size={25} /></div>
          <span className="text-2xl font-black tracking-tight text-white">connectify<span className="text-violet-400">.</span></span>
        </div>
        <h1 className="text-center text-2xl font-bold text-white">{title}</h1>
        <p className="mt-2 text-center text-sm text-slate-400">{subtitle}</p>
        {children}
        <div className="mt-6 text-center text-sm text-slate-400">{footer}</div>
      </section>
    </main>
  );
}
