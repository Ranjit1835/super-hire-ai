import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { ScoreMeter } from "@/components/ScoreMeter";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Lock, XCircle, AlertTriangle, Lightbulb, SearchX, Tags } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { performanceLevel, TONE_BADGE } from "@/lib/score-levels";
import { AnimatedGradientMesh } from "@/components/premium";
import { GoogleIcon } from "@/components/GoogleIcon";
import { rememberRedirect } from "@/lib/safe-redirect";
import type { AtsCheck } from "@/lib/analysis-types";
import { AnalyzedAs, AtsChecklist, BeforeAfter, EvidenceQuote } from "@/components/analysis/ReportHighlights";
import GuestFixCheckout from "@/components/GuestFixCheckout";
import { Button } from "@/components/ui/button";
import { useCurrency } from "@/hooks/useCurrency";
import { fixPrice } from "@/config/pricing";
import { Wand2 } from "lucide-react";
import { WhatsAppLink } from "@/components/WhatsAppLink";
import { countStep } from "@/lib/visitor-stats";
import { FixPreview, fixPreviewCall } from "@/components/analysis/FixPreview";
import { JobMatch } from "@/components/analysis/JobMatch";
import { ScoreProgress } from "@/components/analysis/ScoreProgress";
import { earlierScores } from "@/lib/check-history";

interface GuestResult {
  atsScore: number;
  recruiterScanScore: number;
  keywordStrengthScore: number;
  quantificationScore: number;
  structureScore: number;
  interviewProbability: number;
  marketCompetitivenessLevel: string;
  performanceLevelTag: string;
  contextStatement: string;
  resumeType: string;
  criticalIssuesCount: number;
  warningsCount: number;
  optimizationsCount: number;
  topIssue?: { issue: string; whyItMatters: string; evidence?: string } | null;
  missingKeywords?: string[];
  missingKeywordsCount?: number;
  targetRole?: string | null;
  seniority?: string | null;
  beforeAfter?: { before: string; after: string } | null;
  strengthsCount?: number;
  atsChecks?: AtsCheck[];
  fixPaid?: boolean;
}

function GoogleButton({ onClick, loading, className = "" }: { onClick: () => void; loading: boolean; className?: string }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      disabled={loading}
      className={`rounded-lg font-semibold bg-card text-foreground border border-border hover:bg-muted transition-all flex items-center justify-center gap-2 disabled:opacity-60 ${className}`}
    >
      {loading
        ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-transparent" />
        : <GoogleIcon />}
      Continue with Google
    </motion.button>
  );
}

export default function GuestAnalysis() {
  const { token } = useParams();
  const { user, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [result, setResult] = useState<GuestResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const { pricing, currency } = useCurrency();

  useEffect(() => {
    if (!user || !token || claiming) return;
    setClaiming(true);
    (async () => {
      try {
        const session = await supabase.auth.getSession();
        const accessToken = session.data.session?.access_token;
        const res = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/claim-guest-analysis`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
              ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
            },
            body: JSON.stringify({ guestToken: token }),
          }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Failed to claim analysis");
        if (data?.id) {
          toast({ title: "Analysis unlocked!", description: "Full results are now available." });
          navigate(`/analysis/${data.id}`, { replace: true });
        }
      } catch (err: any) {
        toast({ title: "Could not claim analysis", description: err.message, variant: "destructive" });
        navigate("/dashboard", { replace: true });
      }
    })();
  }, [user, token]);

  useEffect(() => {
    if (!token || user) return;
    (async () => {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-guest-analysis`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            },
            body: JSON.stringify({ token }),
          }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to fetch");
        setResult(data.result);
        setFileName(data.fileName);
        document.title = `${data.fileName} – Preview – HiResume`;
      } catch {
        // Expired (guest results are deleted after 7 days), mistyped, or the network failed:
        // say so here instead of silently dropping the visitor on the home page.
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [token, user]);

  if (loading || claiming) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background relative">
        <AnimatedGradientMesh />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </motion.div>
      </div>
    );
  }

  if (notFound) {
    return (
      <main className="container max-w-lg py-20 px-4 text-center relative z-10">
        <SearchX className="h-10 w-10 text-primary mx-auto mb-4" aria-hidden />
        <h1 className="text-2xl font-bold mb-2">This result isn't available</h1>
        <p className="text-sm text-muted-foreground mb-6">
          Results from a check without an account are kept for 7 days, so this link may have expired.
          It may also be incomplete. Check your resume again for a fresh score, or sign in to see results saved to your account.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link to="/" className="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-primary to-primary text-primary-foreground">
            Check my resume again
          </Link>
          <Link to="/auth" className="px-4 py-2 rounded-lg text-sm font-medium border border-border hover:bg-foreground/5">
            Sign in
          </Link>
        </div>
      </main>
    );
  }

  if (!result) return null;

  const earlier = token ? earlierScores(token) : null;
  const level = performanceLevel(result.atsScore);
  const totalIssues = result.criticalIssuesCount + result.warningsCount + result.optimizationsCount;
  const keywords = result.missingKeywords ?? [];
  const moreKeywords = (result.missingKeywordsCount ?? keywords.length) - keywords.length;

  const continueWithGoogle = async () => {
    setGoogleLoading(true);
    rememberRedirect(`/analysis/guest/${token}`); // Google returns here, and this page claims the scan
    await signInWithGoogle();
    setGoogleLoading(false);
  };
  const useEmail = () => navigate("/auth?returnTo=guest&guestToken=" + token);
  // One primary action on this page: the paid fix. A free account is still offered, but as the
  // quieter option, so it doesn't read as "don't pay".
  const price = fixPrice(pricing, result.resumeType).display;
  const openFix = () => {
    if (result.fixPaid) return navigate(`/fix/guest/${token}`);
    countStep("fix_clicked", "guest_report");
    void fixPreviewCall({ guestToken: token, priceClicked: true }).catch(() => {});
    setCheckoutOpen(true);
  };

  return (
    <div className="min-h-screen bg-background relative">
      <AnimatedGradientMesh />

      {/* Header */}

      <main className="container py-8 max-w-5xl relative z-10">
        {/* Performance Header */}
        <motion.div
          className="rounded-2xl border border-primary/15 glass p-8 mb-10"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="mb-6 space-y-1">
            <AnalyzedAs targetRole={result.targetRole} seniority={result.seniority} />
            <p className="text-sm text-muted-foreground">Your free score is ready, with your biggest issue and one bullet rewritten.</p>
          </div>
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="flex flex-col items-center">
              <ScoreMeter score={result.atsScore} label="" size={160} />
              <p className="text-xs text-muted-foreground mt-1">ATS SCORE</p>
            </div>
            <div className="flex-1 space-y-4 text-center md:text-left">
              <Badge className={`text-sm px-4 py-1.5 ${TONE_BADGE[level.tone]}`}>{level.label}</Badge>
              {result.contextStatement && (
                <p className="text-sm text-muted-foreground italic leading-relaxed">{result.contextStatement}</p>
              )}
            </div>
          </div>
        </motion.div>

        {earlier && <ScoreProgress score={result.atsScore} earlier={earlier} checks={result.atsChecks} />}

        {/* One real finding, so signing in has something behind it */}
        {(result.topIssue || keywords.length > 0) && (
          <motion.section className="mb-10 space-y-4" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            {result.topIssue && (
              <Card className="glass border-destructive/20">
                <CardContent className="pt-6">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-destructive mb-2">
                    <XCircle className="h-4 w-4" aria-hidden /> Biggest issue on your resume
                  </p>
                  <p className="font-semibold text-foreground mb-1">{result.topIssue.issue}</p>
                  {result.topIssue.evidence && <div className="mb-2"><EvidenceQuote text={result.topIssue.evidence} /></div>}
                  <p className="text-sm text-muted-foreground leading-relaxed">{result.topIssue.whyItMatters}</p>
                </CardContent>
              </Card>
            )}
            {keywords.length > 0 && (
              <Card className="glass border-primary/15">
                <CardContent className="pt-6">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary mb-3">
                    <Tags className="h-4 w-4" aria-hidden /> Missing keywords
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {keywords.map((keyword) => <Badge key={keyword} variant="secondary">{keyword}</Badge>)}
                    {moreKeywords > 0 && <Badge variant="outline">+{moreKeywords} more</Badge>}
                  </div>
                </CardContent>
              </Card>
            )}
          </motion.section>
        )}

        {token && !result.fixPaid
          ? <FixPreview token={token} price={price} onFix={openFix} fallback={<BeforeAfter pair={result.beforeAfter} />} />
          : <BeforeAfter pair={result.beforeAfter} />}

        {token && (
          <JobMatch
            source={{ guestToken: token }}
            fixLabel={result.fixPaid ? undefined : `Fix my resume for this job: ${price}`}
            onFix={openFix}
          />
        )}

        {/* Buy the fix straight from here: no account needed */}
        <Card className="glass border-primary/30 bg-primary/5 mb-8">
          <CardContent className="pt-6 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <p className="font-semibold text-foreground">
                {result.fixPaid ? "Your fixed resume is ready" : "Get your whole resume fixed like this"}
              </p>
              <p className="text-sm text-muted-foreground">
                {result.fixPaid
                  ? "Open it any time from this link."
                  : `Every bullet rewritten for your target role, plus a cover letter. PDF and Word. ${price} one-time, no sign-up.`}
              </p>
            </div>
            <Button
              size="lg"
              className="shrink-0"
              onClick={openFix}
            >
              <Wand2 className="h-4 w-4 mr-2" />
              {result.fixPaid ? "Open my fixed resume" : `Fix my resume: ${price}`}
            </Button>
          </CardContent>
        </Card>
        {token && <GuestFixCheckout open={checkoutOpen} onOpenChange={setCheckoutOpen} guestToken={token} resumeType={result?.resumeType} />}

        <AtsChecklist checks={result.atsChecks} />

        {/* Scores */}
        <motion.section className="mb-10" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <h2 className="text-xl font-bold mb-6 text-foreground">Detailed Scores</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6">
            <ScoreMeter score={result.recruiterScanScore} label="Recruiter Scan" />
            <ScoreMeter score={result.keywordStrengthScore} label="Keyword Strength" />
            <ScoreMeter score={result.quantificationScore} label="Quantification" />
            <ScoreMeter score={result.structureScore} label="Structure" />
            <ScoreMeter score={result.interviewProbability} label={result.targetRole ? "Shortlist Readiness" : "Interview Prob."} />
          </div>
        </motion.section>

        {/* Blurred sections with overlay */}
        <div className="relative">
          <div className="filter blur-[8px] select-none pointer-events-none space-y-6">
            {result.criticalIssuesCount > 0 && (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 rounded-lg bg-destructive/10 text-destructive"><XCircle className="h-5 w-5" /></div>
                  <h3 className="text-lg font-bold text-foreground">Critical Issues</h3>
                  <Badge variant="secondary">{result.criticalIssuesCount}</Badge>
                </div>
                {Array.from({ length: result.criticalIssuesCount }).map((_, i) => (
                  <div key={i} className="glass rounded-xl mb-3 p-5 border border-primary/10">
                    <div className="h-4 bg-foreground/5 rounded w-3/4 mb-2" />
                    <div className="h-3 bg-foreground/5 rounded w-1/2" />
                  </div>
                ))}
              </div>
            )}
            {result.warningsCount > 0 && (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 rounded-lg bg-warning/10 text-warning"><AlertTriangle className="h-5 w-5" /></div>
                  <h3 className="text-lg font-bold text-foreground">Strategic Warnings</h3>
                  <Badge variant="secondary">{result.warningsCount}</Badge>
                </div>
                {Array.from({ length: result.warningsCount }).map((_, i) => (
                  <div key={i} className="glass rounded-xl mb-3 p-5 border border-primary/10">
                    <div className="h-4 bg-foreground/5 rounded w-3/4 mb-2" />
                    <div className="h-3 bg-foreground/5 rounded w-1/2" />
                  </div>
                ))}
              </div>
            )}
            {result.optimizationsCount > 0 && (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 rounded-lg bg-primary/10 text-primary"><Lightbulb className="h-5 w-5" /></div>
                  <h3 className="text-lg font-bold text-foreground">Optimizations</h3>
                  <Badge variant="secondary">{result.optimizationsCount}</Badge>
                </div>
                {Array.from({ length: result.optimizationsCount }).map((_, i) => (
                  <div key={i} className="glass rounded-xl mb-3 p-5 border border-primary/10">
                    <div className="h-4 bg-foreground/5 rounded w-3/4 mb-2" />
                    <div className="h-3 bg-foreground/5 rounded w-1/2" />
                  </div>
                ))}
              </div>
            )}
            <div className="glass rounded-xl p-5 border border-primary/10">
              <div className="h-4 bg-foreground/5 rounded w-full mb-3" />
              <div className="h-4 bg-foreground/5 rounded w-5/6 mb-3" />
              <div className="h-4 bg-foreground/5 rounded w-4/5 mb-3" />
              <div className="h-4 bg-foreground/5 rounded w-3/4" />
            </div>
          </div>

          {/* Overlay */}
          <motion.div
            className="absolute inset-0 flex items-center justify-center z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <div className="glass rounded-2xl p-8 max-w-md text-center shadow-2xl shadow-foreground/10 border border-primary/20">
              <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-primary/20 to-primary/20 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                <Lock className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-xl font-bold mb-2 text-foreground">
                {result.fixPaid
                  ? "Your fixed resume is ready"
                  : totalIssues > 0 ? `Fix all ${totalIssues} issues for ${price}` : `Fix your resume for ${price}`}
              </h3>
              <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
                {result.fixPaid
                  ? "Every issue below is already fixed in your new resume."
                  : "Every bullet rewritten, plus a cover letter. PDF and Word, 5 templates. One-time, no sign-up."}
              </p>
              <Button size="lg" className="w-full" onClick={openFix}>
                <Wand2 className="h-4 w-4 mr-2" />
                {result.fixPaid ? "Open my fixed resume" : `Fix my resume: ${price}`}
              </Button>
              {!result.fixPaid && (
                <div className="mt-5 pt-4 border-t border-border/60">
                  <p className="text-xs text-muted-foreground mb-2">Just want the list of issues? Save this report to a free account.</p>
                  <GoogleButton onClick={continueWithGoogle} loading={googleLoading} className="w-full px-4 py-2 text-xs" />
                  <button onClick={useEmail} className="mt-2 text-xs text-primary hover:text-primary transition-colors">
                    Use email instead
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        <Card className="glass border-border mt-10 mb-16">
          <CardContent className="pt-6 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <h2 className="font-semibold text-foreground">Want a person to do your job profiles?</h2>
              <p className="text-sm text-muted-foreground">
                Our team rewrites your {currency === "INR" ? "LinkedIn, Naukri and Indeed" : "LinkedIn and Indeed"} for your target role. {pricing.PROFILE_OPTIMIZATION.display}, one-time.{" "}
                <Link to="/linkedin-profile-makeover" className="underline underline-offset-2">See what's included</Link>
              </p>
            </div>
            <WhatsAppLink
              message={`Hi HiResume, I checked my resume and I'd like help with my job profiles.${result.targetRole ? ` My target role is ${result.targetRole}.` : ""}`}
              place="guest_report"
              className="shrink-0 border border-foreground/70 hover:bg-foreground hover:text-background"
            >
              Ask on WhatsApp
            </WhatsAppLink>
          </CardContent>
        </Card>
      </main>

      {/* Sticky bottom bar */}
      <div data-bottom-bar className="fixed bottom-0 left-0 right-0 z-50 glass-strong border-t border-primary/10 py-3">
        <div className="container flex items-center justify-between gap-3 max-w-5xl">
          <p className="text-sm font-medium text-foreground hidden sm:block">
            {result.fixPaid
              ? "Your fixed resume is ready"
              : totalIssues > 0 ? `${totalIssues} issues found. Fix them all in one go.` : "Get your whole resume fixed"}
          </p>
          <Button className="w-full sm:w-auto" onClick={openFix}>
            <Wand2 className="h-4 w-4 mr-2" />
            {result.fixPaid ? "Open my fixed resume" : `Fix my resume: ${price}`}
          </Button>
        </div>
      </div>
    </div>
  );
}
