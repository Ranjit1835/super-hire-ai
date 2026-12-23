// The resume upload box used on the checker landing pages (/resume-checker, /cv-checker and the role
// pages). Same guest flow as the home page: no account, score in about 15 seconds.
import { RESUME_ACCEPT } from "@/lib/resume-file";
import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ScanningAnimation } from "@/components/ScanningAnimation";
import { UploadFailurePanel } from "@/components/UploadFailurePanel";
import { useGuestResumeUpload } from "@/hooks/useGuestResumeUpload";

export function useCheckerUpload() {
  const inputRef = useRef<HTMLInputElement>(null);
  const state = useGuestResumeUpload();
  return { inputRef, pick: () => inputRef.current?.click(), ...state };
}

/** Full-screen loader while the analysis runs; render it instead of the page. */
export function CheckerScanning() {
  return (
    <div className="theme-paper min-h-screen">
      <SiteHeader variant="paper" />
      <ScanningAnimation />
    </div>
  );
}

export function CheckerUpload({ upload, label = "Upload your resume" }: { upload: ReturnType<typeof useCheckerUpload>; label?: string }) {
  const [dragOver, setDragOver] = useState(false);
  const { inputRef, pick, failure, retry } = upload;

  return (
    <div>
      {failure ? (
        <UploadFailurePanel failure={failure} onRetry={retry} onPickAnother={pick} />
      ) : (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) void upload.upload(f); }}
          className={`rounded-lg border-2 border-dashed p-5 transition-colors ${dragOver ? "border-primary bg-card" : "border-border"}`}
        >
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={pick}
              className="inline-flex items-center gap-2 min-h-[56px] px-6 rounded-md bg-foreground text-background text-lg font-semibold hover:bg-foreground/90 transition-colors"
            >
              <Upload className="h-5 w-5" aria-hidden /> {label}
            </button>
            <span className="text-sm text-muted-foreground">or drop it here · PDF or Word · free, no sign-up</span>
          </div>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={RESUME_ACCEPT}
        className="hidden"
        aria-label="Upload resume file"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload.upload(f); }}
      />
    </div>
  );
}
