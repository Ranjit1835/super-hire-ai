import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Trophy, Upload, TrendingUp, Medal, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AnimatedGradientMesh } from "@/components/premium";
import { SEOHead } from "@/components/SEOHead";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";

interface LeaderboardEntry {
  id: string;
  display_name: string;
  college: string | null;
  industry: string | null;
  role_target: string | null;
  ats_score: number;
  improvement: number;
  created_at: string;
}

const SCORE_COLOR = (s: number) =>
  s >= 80 ? "text-success" : s >= 60 ? "text-warning" : "text-destructive";

const RANK_ICON = (rank: number) => {
  if (rank === 1) return <Medal className="h-5 w-5 text-warning" />;
  if (rank === 2) return <Medal className="h-5 w-5 text-foreground" />;
  if (rank === 3) return <Medal className="h-5 w-5 text-warning" />;
  return <span className="text-sm text-muted-foreground font-mono w-5 text-center">{rank}</span>;
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, x: -12 },
  show: { opacity: 1, x: 0 },
};

export default function Leaderboard() {
  const navigate = useNavigate();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"top" | "recent">("top");

  useEffect(() => {
    const fetchEntries = async () => {
      setLoading(true);
      const base = supabase
        .from("leaderboard_entries")
        .select("id, display_name, college, industry, role_target, ats_score, improvement, created_at")
        .eq("is_public", true)
        .limit(50);

      const { data } = await (tab === "top"
        ? base.order("ats_score", { ascending: false })
        : base.order("created_at", { ascending: false }));
      setEntries(data ?? []);
      setLoading(false);
    };
    fetchEntries();
  }, [tab]);

  return (
    <div className="min-h-screen bg-background relative">
      <SEOHead
        title="Resume Score Leaderboard - Top ATS Scores | HiResume"
        description="See the top-scoring resumes on HiResume. Compare your ATS resume score with other job seekers and climb the leaderboard."
        path="/leaderboard"
        keywords="resume score leaderboard, ATS score ranking, best resume scores, resume competition"
        breadcrumbs={[{ name: "Home", path: "/" }, { name: "Leaderboard", path: "/leaderboard" }]}
      />
      <AnimatedGradientMesh />

      <PublicNavbar />

      <main className="container max-w-3xl pt-24 sm:pt-28 pb-10 px-4 relative z-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-3">
              <Trophy className="h-8 w-8 text-warning" />
              <h1 className="text-3xl font-bold gradient-text-new">Resume Leaderboard</h1>
            </div>
            <p className="text-muted-foreground max-w-md mx-auto">
              Opt-in scores from job seekers worldwide. See where you rank — and get inspired to improve.
            </p>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate("/dashboard")}
              className="mt-4 px-5 py-2.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-primary to-primary text-primary-foreground hover:shadow-lg hover:shadow-foreground/10 transition-all inline-flex items-center gap-2"
            >
              <Upload className="h-4 w-4" /> Check My Score
            </motion.button>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6">
            {([["top", Trophy, "Top Scores"], ["recent", TrendingUp, "Recent"]] as const).map(([key, Icon, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  tab === key
                    ? "bg-gradient-to-r from-primary to-primary text-primary-foreground shadow-lg shadow-foreground/10"
                    : "glass border border-primary/10 text-muted-foreground hover:text-foreground hover:border-primary/30"
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : entries.length === 0 ? (
            <div className="glass rounded-2xl border border-primary/10 text-center py-16 px-6">
              <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No public entries yet. Be the first to share your score!</p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate("/dashboard")}
                className="mt-4 px-5 py-2.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-primary to-primary text-primary-foreground hover:shadow-lg hover:shadow-foreground/10 transition-all"
              >
                Upload My Resume
              </motion.button>
            </div>
          ) : (
            <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-2">
              {entries.map((entry, i) => (
                <motion.div key={entry.id} variants={item}>
                  <div className={`glass rounded-xl border transition-all hover:border-primary/30 card-hover-glow ${
                    i < 3 ? "border-primary/20" : "border-primary/10"
                  }`}>
                    <div className="flex items-center gap-4 py-3 px-4">
                      <div className="flex items-center justify-center w-8 shrink-0">
                        {RANK_ICON(i + 1)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold truncate text-foreground">{entry.display_name}</span>
                          {entry.college && <Badge className="text-xs bg-primary/10 text-primary border-primary/20">{entry.college}</Badge>}
                          {entry.role_target && <span className="text-xs text-muted-foreground hidden sm:inline">{entry.role_target}</span>}
                        </div>
                        {entry.improvement > 0 && (
                          <span className="text-xs text-success">+{entry.improvement} pts improved</span>
                        )}
                      </div>
                      <div className={`text-2xl font-bold font-mono shrink-0 ${SCORE_COLOR(entry.ats_score)}`}>
                        {entry.ats_score}
                        <span className="text-xs text-muted-foreground font-normal">/100</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </motion.div>
      </main>

      <PublicFooter />
    </div>
  );
}
