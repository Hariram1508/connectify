export default function Avatar({ user, size = "md", online = false }) {
  const dimensions = size === "lg" ? "h-14 w-14 text-lg" : "h-10 w-10 text-sm";
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "?";
  return (
    <div className="relative shrink-0">
      {user?.avatar
        ? <img src={user.avatar} alt="" className={`${dimensions} rounded-full object-cover`} />
        : <div className={`${dimensions} grid place-items-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 font-bold text-white`}>{initial}</div>}
      {online && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-panel bg-emerald-400" />}
    </div>
  );
}
