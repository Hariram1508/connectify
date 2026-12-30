import { getAvatarGradient } from "../utils/chat";

export default function Avatar({ user, size = "md", online = false }) {
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-14 w-14 text-lg",
    xl: "h-20 w-20 text-2xl"
  };
  const dotSizes = {
    sm: "h-2.5 w-2.5",
    md: "h-3 w-3",
    lg: "h-3.5 w-3.5",
    xl: "h-4 w-4"
  };
  const dimensions = sizes[size] || sizes.md;
  const dotSize = dotSizes[size] || dotSizes.md;
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "?";
  const gradient = getAvatarGradient(user?.name || user?.email || "");

  return (
    <div className="relative shrink-0">
      {user?.avatar ? (
        <img
          src={user.avatar}
          alt={user?.name || "User avatar"}
          className={`${dimensions} rounded-full object-cover ring-1 ring-white/10`}
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <div
          className={`${dimensions} grid place-items-center rounded-full bg-gradient-to-br ${gradient} font-bold text-white shadow-inner ring-1 ring-white/10`}
        >
          {initial}
        </div>
      )}
      {online && (
        <span
          className={`absolute bottom-0 right-0 ${dotSize} rounded-full border-2 border-panel bg-emerald-400 shadow`}
          title="Online"
        />
      )}
    </div>
  );
}
