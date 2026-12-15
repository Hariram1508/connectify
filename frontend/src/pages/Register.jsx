import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getError } from "../services/api";
import AuthLayout from "../components/AuthLayout";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault(); setError(""); setLoading(true);
    try { await register(form); navigate("/chat"); }
    catch (err) { setError(getError(err)); }
    finally { setLoading(false); }
  };

  return (
    <AuthLayout title="Create your account" subtitle="A better way to stay connected"
      footer={<>Already have an account? <Link className="font-semibold text-violet-400 hover:text-violet-300" to="/login">Sign in</Link></>}>
      <form onSubmit={submit} className="mt-8 space-y-4">
        {error && <p className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
        <label className="block text-sm font-medium text-slate-300">Full name
          <input required minLength="2" maxLength="40" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="mt-2 w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-violet-500" placeholder="Your name" />
        </label>
        <label className="block text-sm font-medium text-slate-300">Email
          <input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="mt-2 w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-violet-500" placeholder="you@example.com" />
        </label>
        <label className="block text-sm font-medium text-slate-300">Password
          <input required minLength="6" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} className="mt-2 w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-violet-500" placeholder="At least 6 characters" />
        </label>
        <button disabled={loading} className="w-full rounded-xl bg-accent py-3 font-semibold text-white transition hover:bg-violet-500">{loading ? "Creating account..." : "Create account"}</button>
      </form>
    </AuthLayout>
  );
}
