import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Video,
  VideoOff
} from "lucide-react";
import { useEffect, useRef } from "react";
import { formatDuration } from "../utils/chat";
import Avatar from "./Avatar";

export default function CallModal({
  callState,
  onAccept,
  onReject,
  onEnd,
  onToggleMute,
  onToggleVideo
}) {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  useEffect(() => {
    if (localVideoRef.current && callState.localStream) {
      localVideoRef.current.srcObject = callState.localStream;
    }
  }, [callState.localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && callState.remoteStream) {
      remoteVideoRef.current.srcObject = callState.remoteStream;
    }
  }, [callState.remoteStream]);

  if (!callState || callState.status === "idle") return null;

  const isVideo = callState.callType === "video";
  const peer = callState.peerUser;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-between bg-[#070b14]/95 p-6 backdrop-blur-lg">
      {/* Remote video background when active video call */}
      {isVideo && callState.remoteStream && (
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="absolute inset-0 h-full w-full object-cover opacity-95"
        />
      )}

      {/* Remote audio element for audio-only calls */}
      {!isVideo && callState.remoteStream && (
        <video ref={remoteVideoRef} autoPlay playsInline className="hidden" />
      )}

      {/* Local PiP preview */}
      {isVideo && callState.localStream && (
        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          className="absolute right-5 top-5 z-20 h-40 w-28 rounded-2xl border border-white/20 bg-black object-cover shadow-2xl sm:h-48 sm:w-36"
        />
      )}

      {/* Top info */}
      <div className="relative z-10 mt-8 flex flex-col items-center text-center">
        {(!isVideo || !callState.remoteStream) && (
          <div className="mb-5 rounded-full p-2 ring-4 ring-violet-500/25">
            <Avatar user={peer} size="xl" online />
          </div>
        )}
        <h2 className="text-2xl font-bold text-white drop-shadow">
          {peer?.name || "Connectify User"}
        </h2>
        <p className="mt-1.5 rounded-full bg-black/35 px-3.5 py-1 text-sm font-medium text-violet-200 backdrop-blur-sm">
          {callState.status === "incoming" &&
            `Incoming ${isVideo ? "video" : "audio"} call...`}
          {callState.status === "calling" && "Calling..."}
          {callState.status === "connected" && formatDuration(callState.duration)}
        </p>
      </div>

      {/* Controls */}
      <div className="relative z-10 mb-8 flex items-center gap-4">
        {callState.status === "incoming" ? (
          <>
            <button
              onClick={onReject}
              className="grid h-16 w-16 place-items-center rounded-full bg-rose-600 text-white shadow-xl transition hover:scale-105 hover:bg-rose-500"
              title="Decline"
            >
              <PhoneOff size={26} />
            </button>
            <button
              onClick={onAccept}
              className="grid h-16 w-16 animate-pulse place-items-center rounded-full bg-emerald-600 text-white shadow-xl transition hover:scale-105 hover:bg-emerald-500"
              title="Accept"
            >
              {isVideo ? <Video size={26} /> : <Phone size={26} />}
            </button>
          </>
        ) : (
          <>
            <button
              onClick={onToggleMute}
              className={`grid h-14 w-14 place-items-center rounded-full border transition ${
                callState.muted
                  ? "border-rose-400/50 bg-rose-500/25 text-rose-200"
                  : "border-white/15 bg-white/10 text-white hover:bg-white/20"
              }`}
              title={callState.muted ? "Unmute" : "Mute"}
            >
              {callState.muted ? <MicOff size={22} /> : <Mic size={22} />}
            </button>

            {isVideo && (
              <button
                onClick={onToggleVideo}
                className={`grid h-14 w-14 place-items-center rounded-full border transition ${
                  callState.videoOff
                    ? "border-rose-400/50 bg-rose-500/25 text-rose-200"
                    : "border-white/15 bg-white/10 text-white hover:bg-white/20"
                }`}
                title={callState.videoOff ? "Turn camera on" : "Turn camera off"}
              >
                {callState.videoOff ? <VideoOff size={22} /> : <Video size={22} />}
              </button>
            )}

            <button
              onClick={onEnd}
              className="grid h-14 w-14 place-items-center rounded-full bg-rose-600 text-white shadow-xl transition hover:scale-105 hover:bg-rose-500"
              title="End call"
            >
              <PhoneOff size={22} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
