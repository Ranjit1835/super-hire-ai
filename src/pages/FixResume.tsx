import { useEffect, useMemo, useState } from "react";
import { countUnsupportedChars } from "@/lib/pdf-text";
import { Link, useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { generateResumePdf, downloadPdf, TemplateType } from "@/lib/pdf-generator";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Download, FileText, Briefcase, Award, Minus, Target, Pencil, Eye, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import ResumePreview, { FixedContent } from "@/components/fix-resume/ResumePreview";
import { AnimatedGradientMesh } from "@/components/premium";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { countPlaceholders } from "@/lib/resume-placeholders";
import { rememberGuestFix } from "@/lib/razorpay";
import { downloadBytes } from "@/lib/download";

const templates: { id: TemplateType; label: string; icon: typeof FileText; desc: string; color: string }[] = [
  { id: "classic", label: "Classic ATS", icon: FileText, desc: "Black & white, maximum ATS compatibility", color: "violet" },
  { id: "modern", label: "Modern Tech", icon: Briefcase, desc: "Blue accents, skill tags, clean spacing", color: "cyan" },
  { id: "executive", label: "Executive Pro", icon: Award, desc: "Navy & gold, premium leadership layout", color: "amber" },
  { id: "minimal", label: "Minimal Clean", icon: Minus, desc: "Light grey, thin lines, high readability", color: "slate" },
  { id: "impact", label: "Impact-Focused", icon: Target, desc: "Achievements highlighted, metrics emphasized", color: "emerald" },
];

type FileKind = "pdf" | "docx";

export default function FixResume() {
  // /fix/:id for a signed-in user, /fix/guest/:token for a Resume Fix bought without an account.
  const { id, token } = useParams();
  const isGuest = !!token;
  const backTo = isGuest ? `/analysis/guest/${token}` : `/analysis/${id}`;
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [fixedContent, setFixedContent] = useState<FixedContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [template, setTemplate] = useState<TemplateType>("classic");
  const [editable, setEditable] = useState(false);
  // Which file they asked for, while we warn about unfilled placeholders.
  const [confirmDownload, setConfirmDownload] = useState<FileKind | null>(null);
  const [targetJob, setTargetJob] = useState("");

  useEffect(() => {
    if (!isGuest) return;
    rememberGuestFix(token!);
    let tries = 0;
    // Right after paying, the payment can still be confirming (webhook vs browser), so retry briefly.
    const run = async (): Promise<void> => {
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fix-resume`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({ guestToken: token }),
      });
      if (res.status === 402 && tries++ < 5) { await new Promise((r) => setTimeout(r, 3000)); return run(); }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({ title: res.status === 402 ? "Payment not found yet" : "Couldn't open your fix", description: data?.error, variant: "destructive" });
        navigate(backTo);
        return;
      }
      applyFixedContent(data.fixedContent);
    };
    setGenerating(true);
    run().catch((e) => toast({ title: "Fix generation failed", description: e.message, variant: "destructive" }))
      .finally(() => { setLoading(false); setGenerating(false); });
  }, [token]);

  useEffect(() => {
    if (isGuest || !id || !user) return;

    const checkAccess = async () => {
      try {
        const session = (await supabase.auth.getSession()).data.session;
        const res = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-fix-access?resumeAnalysisId=${id}`,
          { headers: { Authorization: `Bearer ${session?.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY } }
        );
        const accessData = await res.json();
        if (!accessData.canAccess) {
          toast({ title: "Payment required", description: "Please unlock this resume fix first.", variant: "destructive" });
          navigate(backTo);
          return;
        }
      } catch {
        toast({ title: "Access check failed", variant: "destructive" });
        navigate(backTo);
        return;
      }

      const { data } = await supabase
        .from("resume_analyses")
        .select("*")
        .eq("id", id)
        .eq("user_id", user.id)
        .single();
      if (data) {
        generateFix(data);
      } else {
        setLoading(false);
      }
    };
    checkAccess();
  }, [id, user]);

  const generateFix = async (analysisData: any) => {
    setGenerating(true);
    try {
      // The server reads the resume itself and checks this analysis is paid for.
      const { data, error } = await supabase.functions.invoke("fix-resume", {
        body: { resumeAnalysisId: analysisData.id },
      });
      if (error) throw error;
      applyFixedContent(data?.fixedContent);
    } catch (err: any) {
      console.error("Fix generation failed:", err);
      toast({ title: "Fix generation failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
      setGenerating(false);
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const applyFixedContent = (fc: any) => {
      if (!fc) throw new Error("No content returned");
      const strings = (list: unknown): string[] => (Array.isArray(list) ? list : []).filter((s): s is string => typeof s === "string" && !!s.trim());
      setTargetJob(typeof fc.targetJob === "string" ? fc.targetJob : "");
      setFixedContent({
        name: fc.name || "Name",
        email: fc.email || "",
        phone: fc.phone || "",
        summary: fc.summary || "",
        experience: (fc.experience || []).map((e: any) => ({
          title: e.title || "",
          company: e.company || "",
          duration: e.duration || "",
          bullets: (e.bullets || []).filter((b: any) => typeof b === "string" && b.trim()),
        })),
        education: (fc.education || []).map((e: any) => ({
          degree: e.degree || "",
          school: e.school || "",
          year: e.year || "",
        })),
        skills: strings(fc.skills),
        links: strings(fc.links),
        projects: (fc.projects || []).map((p: { name?: string; tech?: string; bullets?: unknown }) => ({ name: p.name || "", tech: p.tech || "", bullets: strings(p.bullets) })),
        certifications: strings(fc.certifications),
      });
  };

  // The AI leaves [placeholders] where the resume had no real number; don't let them slip into a PDF unnoticed.
  const placeholderCount = useMemo(() => countPlaceholders(fixedContent), [fixedContent]);

  const handleDownload = (kind: FileKind) => {
    if (placeholderCount > 0) setConfirmDownload(kind);
    else void downloadNow(kind);
  };

  const downloadNow = async (kind: FileKind) => {
    if (!fixedContent) return;
    const fileName = `${fixedContent.name.normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "_") || "My"}_Resume`;
    try {
      if (kind === "docx") {
        const { resumeDocx, DOCX_TYPE } = await import("@/lib/docx-write");
        downloadBytes(resumeDocx(fixedContent), `${fileName}.docx`, DOCX_TYPE);
        toast({ title: "Downloaded!", description: "Your Word file uses one simple layout, so you can edit it freely." });
        return;
      }
      const bytes = await generateResumePdf(fixedContent, template);
      downloadPdf(bytes, `${fileName}.pdf`);
      toast(countUnsupportedChars(fixedContent) > 0
        ? { title: "Downloaded — some characters were left out", description: "The PDF uses standard fonts (best for ATS), which can't show some characters such as Hindi script. Those characters were left out; write your name and details in English letters for the best result." }
        : { title: "Downloaded!", description: "Your fixed resume PDF has been downloaded." });
    } catch (err: any) {
      console.error("PDF generation error:", err);
      toast({ title: "Download failed", description: err.message, variant: "destructive" });
    }
  };

  if (loading || generating) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background relative">
        <AnimatedGradientMesh />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center relative z-10"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="mx-auto mb-4"
          >
            <Loader2 className="h-10 w-10 text-primary" />
          </motion.div>
          <p className="text-muted-foreground">{generating ? "AI is generating your improved resume..." : "Loading..."}</p>
        </motion.div>
      </div>
    );
  }

  if (!fixedContent) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background relative">
        <AnimatedGradientMesh />
        <div className="text-center relative z-10">
          <p className="text-muted-foreground mb-4">Could not generate fixed resume</p>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate(backTo)}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-primary to-primary text-primary-foreground hover:shadow-lg hover:shadow-foreground/10 transition-all"
          >
            Back to Analysis
          </motion.button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative">
      <AnimatedGradientMesh />

      <div className="border-b border-primary/10 glass-strong sticky top-16 z-40">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate(backTo)} className="text-muted-foreground hover:text-foreground hover:bg-primary/5">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <span className="hidden sm:inline font-semibold text-sm text-foreground">Fix My Resume</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={editable ? "default" : "outline"}
              size="sm"
              onClick={() => setEditable(!editable)}
              className={editable ? "bg-gradient-to-r from-primary to-primary text-primary-foreground border-0" : "border-primary/20 hover:border-primary/40"}
            >
              {editable ? <><Eye className="h-4 w-4 mr-1" /> Preview</> : <><Pencil className="h-4 w-4 mr-1" /> Edit</>}
            </Button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleDownload("pdf")}
              className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-primary to-primary text-primary-foreground hover:shadow-lg hover:shadow-foreground/10 transition-all flex items-center gap-1"
            >
              <Download className="h-4 w-4" /> PDF
            </motion.button>
            <Button variant="outline" size="sm" onClick={() => handleDownload("docx")} className="border-primary/20">
              <Download className="h-4 w-4 mr-1" /> Word
            </Button>
          </div>
        </div>
      </div>

      <main className="container py-8 max-w-6xl relative z-10">
        {isGuest && (
          <div className="mb-6 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm flex flex-col sm:flex-row sm:items-center gap-3">
            <p className="flex-1 text-foreground">
              <span className="font-semibold">Bookmark this page.</span> This link is your access to the fix you bought.
              Create a free account to keep it with your resume checks.
            </p>
            <Link
              to={`/auth?returnTo=guest&guestToken=${token}`}
              className="shrink-0 px-3 py-1.5 rounded-lg border border-primary/40 text-primary font-medium hover:bg-primary/10"
            >
              Save to an account
            </Link>
          </div>
        )}
        {targetJob && <p className="mb-6 text-sm text-foreground">Written for: <strong>{targetJob}</strong></p>}

        {/* Template Selection */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <h2 className="text-xl font-bold mb-2 text-foreground">Choose Your Template</h2>
          <p className="text-sm text-muted-foreground mb-5">Each template uses a structurally different layout optimized for ATS parsing.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {templates.map((t) => (
              <motion.button
                key={t.id}
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                className={`text-left p-4 rounded-xl border-2 transition-all ${
                  template === t.id
                    ? `border-primary bg-primary/5`
                    : "border-primary/10 glass hover:border-primary/30 card-hover-glow"
                }`}
                onClick={() => setTemplate(t.id)}
              >
                <div className={`h-9 w-9 rounded-lg flex items-center justify-center mb-2 ${
                  template === t.id ? "bg-primary/20 border border-primary/30" : "bg-foreground/5 border border-primary/10"
                }`}>
                  <t.icon className={`h-4 w-4 ${template === t.id ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <p className="font-semibold text-sm text-foreground">{t.label}</p>
                <p className="text-xs text-muted-foreground mt-1 leading-snug">{t.desc}</p>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {placeholderCount > 0 && (
          <div role="status" className="mb-6 rounded-xl border border-warning/30 bg-warning/10 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1 text-sm">
              <p className="font-semibold text-warning">
                {placeholderCount} {placeholderCount === 1 ? "spot needs" : "spots need"} your real numbers
              </p>
              <p className="text-muted-foreground mt-1">
                Where your resume didn't include a figure, we left a highlighted placeholder like <mark className="rounded px-0.5 bg-warning/25 text-warning">[X%]</mark> instead of inventing one.
                Replace each with a number you can explain in an interview — or remove it.
              </p>
            </div>
            {!editable && (
              <Button size="sm" onClick={() => setEditable(true)} className="shrink-0"><Pencil className="h-4 w-4 mr-1" /> Fill them in</Button>
            )}
          </div>
        )}

        {/* Preview */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <h2 className="text-xl font-bold mb-4 text-foreground">
            Resume Preview — {templates.find(t => t.id === template)?.label}
            {editable && <span className="text-primary text-sm font-normal ml-2">(Editing Mode)</span>}
          </h2>
          <ResumePreview
            content={fixedContent}
            template={template}
            editable={editable}
            onContentChange={setFixedContent}
          />
        </motion.div>

        <div className="flex flex-wrap justify-center gap-3 mt-8">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => handleDownload("pdf")}
            className="px-8 py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-primary to-primary text-primary-foreground hover:shadow-xl hover:shadow-foreground/10 transition-all inline-flex items-center gap-2"
          >
            <Download className="h-4 w-4" /> Download as PDF
          </motion.button>
          <Button variant="outline" size="lg" className="rounded-xl" onClick={() => handleDownload("docx")}>
            <Download className="h-4 w-4 mr-2" /> Download as Word
          </Button>
        </div>
      </main>

      <AlertDialog open={!!confirmDownload} onOpenChange={(open) => { if (!open) setConfirmDownload(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{placeholderCount} placeholder{placeholderCount === 1 ? " is" : "s are"} still in your resume</AlertDialogTitle>
            <AlertDialogDescription>
              Text like [X%] will appear in the file exactly as written. Replace it with your real figures first, or remove it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setEditable(true)}>Fill them in</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (confirmDownload) void downloadNow(confirmDownload); }}>Download anyway</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
