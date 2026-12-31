import { ArrowLeft, Loader2, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_URL, api, getError } from "../services/api";

export default function Login({ initialMode = "Login" }) {
  const [currentState, setCurrentState] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [bio, setBio] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [isDataSubmitted, setIsDataSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { login, register, loginWithToken, updateUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Handle Google OAuth redirect callback (?token=... or ?error=...)
  useEffect(() => {
    const token = searchParams.get("token");
    const oauthError = searchParams.get("error");

    if (oauthError) {
      setError(oauthError);
      setSearchParams({}, { replace: true });
      return;
    }

    if (token) {
      setLoading(true);
      loginWithToken(token)
        .then(() => navigate("/chat", { replace: true }))
        .catch((err) => {
          setError(getError(err));
          setSearchParams({}, { replace: true });
        })
        .finally(() => setLoading(false));
    }
  }, [loginWithToken, navigate, searchParams, setSearchParams]);

  const handleGoogleAuth = () => {
    window.location.href = `${API_URL}/api/auth/google`;
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    setError("");

    if (currentState === "Sign Up" && !isDataSubmitted) {
      if (!name.trim() || !email.trim() || password.length < 6) {
        setError("Enter name, valid email, and password (6+ chars)");
        return;
      }
      if (!agreed) {
        setError("Please agree to the terms of use & privacy policy");
        return;
      }
      setIsDataSubmitted(true);
      return;
    }

    setLoading(true);
    try {
      if (currentState === "Sign Up") {
        await register({ name: name.trim(), email: email.trim(), password });
        if (bio.trim()) {
          try {
            const { data } = await api.patch("/users/me", { about: bio.trim() });
            updateUser(data);
          } catch {
            // bio update is optional if it fails
          }
        }
      } else {
        await login({ email: email.trim(), password });
      }
      navigate("/chat");
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ping-bg flex min-h-screen w-full items-center justify-center overflow-y-auto px-4 py-6 sm:px-6 md:px-8">
      <div className="flex w-full max-w-5xl flex-col items-center justify-center gap-7 sm:gap-10 md:flex-row md:gap-14 lg:gap-20">
        {/* Left Brand Showcase (Ping-Chat style) */}
        <div className="flex shrink-0 flex-col items-center justify-center gap-3 sm:gap-5">
          <div className="grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-purple-400 via-violet-500 to-indigo-600 shadow-2xl shadow-violet-900/60 sm:h-32 sm:w-32 md:h-40 md:w-40">
            <MessageCircle className="h-10 w-10 text-white sm:h-16 sm:w-16 md:h-20 md:w-20" strokeWidth={2.2} />
          </div>
          <h1 className="text-center text-3xl font-semibold tracking-tight text-white sm:text-4xl md:text-5xl">
            Connectify
          </h1>
          <p className="max-w-[220px] text-center text-xs text-slate-400 sm:text-sm">
            Live chat, groups, voice notes & calls with friends.
          </p>
        </div>

        {/* Right Glass Auth Card (Ping-Chat exact style) */}
        <form
          onSubmit={onSubmitHandler}
          className="flex w-full max-w-md flex-col gap-3.5 rounded-2xl border-2 border-gray-500/60 bg-white/[0.08] p-5 text-white shadow-2xl backdrop-blur-xl sm:gap-4 sm:p-7 md:p-8"
        >
          <h2 className="flex items-center justify-between gap-3 text-xl font-medium sm:text-2xl">
            <span>{currentState}</span>
            {isDataSubmitted && (
              <button
                type="button"
                onClick={() => setIsDataSubmitted(false)}
                className="rounded-lg p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
                title="Back"
              >
                <ArrowLeft size={20} />
              </button>
            )}
          </h2>

          {currentState === "Sign Up" && !isDataSubmitted && (
            <input
              onChange={(e) => setName(e.target.value)}
              type="text"
              value={name}
              placeholder="Full Name"
              required
              className="w-full rounded-md border border-gray-500 bg-transparent p-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 sm:p-3 sm:text-base"
            />
          )}

          {!isDataSubmitted && (
            <>
              <input
                onChange={(e) => setEmail(e.target.value)}
                value={email}
                type="email"
                placeholder="Email Address"
                required
                className="w-full rounded-md border border-gray-500 bg-transparent p-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 sm:p-3 sm:text-base"
              />
              <input
                onChange={(e) => setPassword(e.target.value)}
                value={password}
                type="password"
                placeholder="Enter Password"
                required
                className="w-full rounded-md border border-gray-500 bg-transparent p-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 sm:p-3 sm:text-base"
              />
            </>
          )}

          {currentState === "Sign Up" && isDataSubmitted && (
            <textarea
              onChange={(e) => setBio(e.target.value)}
              value={bio}
              rows={4}
              maxLength={140}
              placeholder="Set your bio (e.g. Hey there! I am using Connectify.)"
              className="w-full resize-none rounded-md border border-gray-500 bg-transparent p-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 sm:p-3 sm:text-base"
            />
          )}

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-gradient-to-r from-purple-400 to-violet-600 py-2.5 text-sm font-medium text-white shadow-lg shadow-violet-950/50 transition hover:opacity-90 sm:py-3 sm:text-base"
          >
            {loading && <Loader2 size={17} className="animate-spin" />}
            {currentState === "Sign Up"
              ? isDataSubmitted
                ? "Continue to Chat"
                : "Create Account"
              : "Login"}
          </button>

          {!isDataSubmitted && (
            <>
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="h-px flex-1 bg-gray-500/60" />
                <span className="text-xs text-gray-400 sm:text-sm">OR</span>
                <div className="h-px flex-1 bg-gray-500/60" />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleAuth}
                className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-md bg-white py-2.5 text-sm font-medium text-gray-700 shadow transition hover:bg-gray-100 sm:py-3 sm:text-base"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  className="h-5 w-5 shrink-0"
                >
                  <path
                    fill="#FFC107"
                    d="M43.6 20.5H42V20H24v8h11.3C33.6 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.7 1.1 7.8 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z"
                  />
                  <path
                    fill="#FF3D00"
                    d="M6.3 14.7l6.6 4.8C14.7 16.1 19 12 24 12c3 0 5.7 1.1 7.8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"
                  />
                  <path
                    fill="#4CAF50"
                    d="M24 44c5.1 0 9.7-2 13.1-5.2l-6.1-5.2C29.3 35.1 26.8 36 24 36c-5.3 0-9.6-3.3-11.2-8l-6.5 5C9.6 39.7 16.3 44 24 44z"
                  />
                  <path
                    fill="#1976D2"
                    d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.1-3.1 5.5-5.3 7l6.1 5.2C39.7 36.6 44 30.8 44 24c0-1.2-.1-2.4-.4-3.5z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            </>
          )}

          {currentState === "Sign Up" && !isDataSubmitted && (
            <label className="flex cursor-pointer items-start justify-center gap-2 text-center text-xs text-gray-300 sm:text-sm">
              <input
                onChange={(e) => setAgreed(e.target.checked)}
                type="checkbox"
                checked={agreed}
                className="mt-0.5 shrink-0 cursor-pointer accent-violet-500"
              />
              <span>Agree to the terms of use & privacy policy.</span>
            </label>
          )}

          {!isDataSubmitted && (
            <div className="flex flex-col items-center justify-center gap-2 pt-1 text-center">
              {currentState === "Sign Up" ? (
                <p className="text-xs text-gray-400 sm:text-sm">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentState("Login");
                      setIsDataSubmitted(false);
                      setError("");
                    }}
                    className="font-medium text-violet-400 hover:text-violet-300"
                  >
                    Login here
                  </button>
                </p>
              ) : (
                <p className="text-xs text-gray-400 sm:text-sm">
                  Create an account{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentState("Sign Up");
                      setIsDataSubmitted(false);
                      setError("");
                    }}
                    className="font-medium text-violet-400 hover:text-violet-300"
                  >
                    Click here
                  </button>
                </p>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
