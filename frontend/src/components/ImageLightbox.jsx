import { Download, X } from "lucide-react";

export default function ImageLightbox({ attachment, onClose }) {
  if (!attachment) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="absolute right-4 top-4 flex items-center gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <a
          href={attachment.url}
          download={attachment.name || "image"}
          target="_blank"
          rel="noreferrer"
          className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          title="Open / Download"
        >
          <Download size={18} />
        </a>
        <button
          onClick={onClose}
          className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          title="Close"
        >
          <X size={20} />
        </button>
      </div>

      <img
        src={attachment.url}
        alt={attachment.name || "Image preview"}
        className="max-h-[85vh] max-w-[92vw] rounded-xl object-contain shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      />

      {attachment.name && (
        <p className="mt-3 text-sm text-slate-300">{attachment.name}</p>
      )}
    </div>
  );
}
