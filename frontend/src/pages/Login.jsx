import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getError } from "../services/api";
import AuthLayout from "../components/AuthLayout";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault(); setError(""); setLoading(true);
    try { await login(form); navigate("/chat"); }
    catch (err) { setError(getError(err)); }
    finally { setLoading(false); }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue your conversations"
      footer={<>New to Connectify? <Link className="font-semibold text-violet-400 hover:text-violet-300" to="/register">Create an account</Link></>}>
      <form onSubmit={submit} className="mt-8 space-y-4">
        {error && <p className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
        <label className="block text-sm font-medium text-slate-300">Email
          <input required type="email" autoComplete="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="mt-2 w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none transition focus:border-violet-500" placeholder="you@example.com" />
        </label>
        <label className="block text-sm font-medium text-slate-300">Password
          <input required type="password" autoComplete="current-password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} className="mt-2 w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none transition focus:border-violet-500" placeholder="Enter your password" />
        </label>
        <button disabled={loading} className="w-full rounded-xl bg-accent py-3 font-semibold text-white transition hover:bg-violet-500">{loading ? "Signing in..." : "Sign in"}</button>
      </form>
    </AuthLayout>
  );
}
