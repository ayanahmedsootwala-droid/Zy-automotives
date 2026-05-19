import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Github, GitBranch, GitCommit, RefreshCw, ExternalLink,
  AlertCircle, CheckCircle2, Lock, Loader2, LinkIcon, Trash2,
  Upload, Database, FileCode, ChevronDown, ChevronUp,
  Info, Terminal, Copy, Check, Plus, Settings, GitFork,
  ShieldCheck, PackageOpen, RotateCcw, Zap, Eye, EyeOff, FolderArchive,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { useSourceZip } from '@/hooks/use-source-zip';
import { cn } from '@/lib/utils';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
interface RepoInfo {
  full_name: string; description: string | null; html_url: string;
  default_branch: string; stargazers_count: number; open_issues_count: number;
  updated_at: string; private: boolean; language: string | null;
  pushed_at: string; size: number;
}
interface CommitInfo {
  sha: string; message: string; author_name: string;
  author_date: string; html_url: string;
}
interface BranchInfo { name: string; sha: string; }
interface PushLog { step: string; ok: boolean; detail?: string; }

const TOKEN_KEY = 'xyz_gh_token';
const REPO_KEY  = 'xyz_gh_repo';
const GITHUB_API = 'https://api.github.com';

// ─────────────────────────────────────────────────────────────────────────────
// GitHub REST helper — direct from browser, no edge function needed
// ─────────────────────────────────────────────────────────────────────────────
async function ghFetch(
  token: string,
  path: string,
  opts: RequestInit = {},
): Promise<any> {
  const url = path.startsWith('http') ? path : `${GITHUB_API}${path}`;
  const res = await fetch(url, {
    ...opts,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      ...(opts.headers ?? {}),
    },
  });
  if (!res.ok) {
    let body = '';
    try { const j = await res.json(); body = j.message ?? JSON.stringify(j); }
    catch { body = await res.text().catch(() => res.statusText); }
    throw new Error(`GitHub ${res.status}: ${body}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

// ─────────────────────────────────────────────────────────────────────────────
// Encode string to base64 (works for Unicode via TextEncoder)
// ─────────────────────────────────────────────────────────────────────────────
function toBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach(b => binary += String.fromCharCode(b));
  return btoa(binary);
}

// ─────────────────────────────────────────────────────────────────────────────
// Collect all project files to push
// ─────────────────────────────────────────────────────────────────────────────
async function collectAllFiles(
  onProgress: (label: string, pct: number) => void,
): Promise<{ path: string; content: string }[]> {
  const files: { path: string; content: string }[] = [];

  // 1. Source code files — fetch raw from the server
  onProgress('Reading source files…', 5);
  const srcPaths = [
    'src/App.tsx', 'src/main.tsx', 'src/routes.tsx',
    'src/db/supabase.ts', 'src/lib/utils.ts', 'src/lib/format-pkr.ts', 'src/lib/i18n.ts',
    'src/types/types.ts', 'src/types/index.ts',
    'src/contexts/AuthContext.tsx', 'src/contexts/ThemeContext.tsx',
    'src/contexts/CompareContext.tsx', 'src/contexts/I18nContext.tsx',
    'src/hooks/use-site-settings.ts', 'src/hooks/use-home-sections.ts',
    'src/hooks/use-car-make-data.ts', 'src/hooks/use-debounce.ts',
    'src/hooks/use-mobile.tsx', 'src/hooks/use-supabase-upload.ts',
    'src/pages/HomePage.tsx', 'src/pages/InventoryPage.tsx',
    'src/pages/CarDetailPage.tsx', 'src/pages/AuctionsPage.tsx',
    'src/pages/AuctionDetailPage.tsx', 'src/pages/AuthPage.tsx',
    'src/pages/BlogPage.tsx', 'src/pages/BlogDetailPage.tsx',
    'src/pages/ContactPage.tsx', 'src/pages/ComparePage.tsx',
    'src/pages/SellCarPage.tsx', 'src/pages/NotFound.tsx',
    'src/pages/admin/AdminPanel.tsx', 'src/pages/admin/AdminGitHub.tsx',
    'src/pages/admin/AdminAnalytics.tsx', 'src/pages/admin/AdminAuctions.tsx',
    'src/pages/admin/AdminSettings.tsx', 'src/pages/admin/AdminVehicleDB.tsx',
    'src/pages/admin/AdminDealers.tsx', 'src/pages/admin/AdminHeroBanner.tsx',
    'src/pages/admin/AdminSEOSettings.tsx', 'src/pages/admin/AdminTestimonials.tsx',
    'src/pages/admin/AdminThemeCustomizer.tsx', 'src/pages/admin/AdminHomeSections.tsx',
    'src/pages/admin/AdminCarousel.tsx', 'src/pages/admin/AdminBrandSettings.tsx',
    'src/pages/admin/AdminDealershipTeams.tsx', 'src/pages/admin/AdminInquiryManagement.tsx',
    'src/pages/dashboard/DashboardLayout.tsx',
    'src/pages/dealer/DealerDashboard.tsx', 'src/pages/dealer/DealerInventory.tsx',
    'src/pages/dealer/DealerLeads.tsx', 'src/pages/dealer/DealerSales.tsx',
    'src/pages/dealer/DealerAnalytics.tsx', 'src/pages/dealer/DealerLayout.tsx',
    'src/pages/dealer/DealerActivityLog.tsx', 'src/pages/dealer/DealerCommunication.tsx',
    'src/components/layouts/Header.tsx', 'src/components/layouts/Footer.tsx',
    'src/components/layouts/WhatsAppButton.tsx',
    'src/components/cars/CarCard.tsx', 'src/components/cars/AuctionCard.tsx',
    'src/components/cars/CompareBar.tsx',
    'src/components/common/ErrorBoundary.tsx', 'src/components/common/LazyImage.tsx',
    'src/components/common/IntersectObserver.tsx', 'src/components/common/PageMeta.tsx',
    'src/components/ai/AIDescriptionGenerator.tsx',
    'src/components/home/AuctionTicker.tsx', 'src/components/home/NewsletterSection.tsx',
    'src/components/home/StatsSection.tsx', 'src/components/home/TestimonialsSection.tsx',
    'vite.config.ts', 'tailwind.config.js', 'tsconfig.json',
    'index.html', 'package.json', 'postcss.config.js',
    'supabase/functions/github-push/index.ts',
    'supabase/functions/_shared/cors.ts',
  ];

  let loaded = 0;
  for (const p of srcPaths) {
    try {
      const res = await fetch(`/${p}?raw=1`, { cache: 'no-store' });
      if (res.ok) {
        const text = await res.text();
        if (text && !text.startsWith('<!DOCTYPE')) {
          files.push({ path: p, content: text });
        }
      }
    } catch { /* skip */ }
    loaded++;
    onProgress(`Reading source files (${loaded}/${srcPaths.length})…`, 5 + (loaded / srcPaths.length) * 25);
  }

  // 2. DB schema snapshot
  onProgress('Fetching database schema…', 32);
  try {
    const tables = [
      'cars','car_brands','car_models','car_variants','profiles','inquiries',
      'auctions','auction_bids','auction_deposits','auction_watchlist',
      'wishlists','blog_posts','site_settings','homepage_sections',
      'hero_banners','testimonials','dealer_profiles','dealer_leads',
      'dealer_tasks','dealer_sales','dealer_quotes','dealer_activity_log',
      'dealership_team_members','carousel_brands',
    ];
    const lines = [
      '-- XYZ Automobiles — Supabase Schema Snapshot',
      `-- Generated: ${new Date().toISOString()}`,
      '',
    ];
    for (const tbl of tables) {
      try {
        const { data } = await supabase.from(tbl).select('*').limit(1);
        if (data && data.length > 0) {
          lines.push(`-- TABLE: ${tbl}`);
          lines.push(`-- COLUMNS: ${Object.keys(data[0]).join(', ')}`);
          lines.push('');
        }
      } catch { /* skip */ }
    }
    files.push({ path: 'supabase/schema-snapshot.sql', content: lines.join('\n') });
  } catch { /* continue */ }

  // 3. Car listings
  onProgress('Fetching car listings…', 45);
  try {
    const { data } = await supabase.from('cars')
      .select('id,title,make,model,year,price,status,fuel_type,transmission,body_type,mileage,color,condition,created_at')
      .order('created_at', { ascending: false }).limit(200);
    if (data?.length) files.push({ path: 'data/listings.json', content: JSON.stringify(data, null, 2) });
  } catch { /* continue */ }

  // 4. Site settings + brands + models + auctions + blog
  onProgress('Fetching site data…', 58);
  try {
    const [settingsRes, brandsRes, modelsRes, auctionsRes, blogRes] = await Promise.all([
      supabase.from('site_settings').select('key,value'),
      supabase.from('car_brands').select('*').order('name'),
      supabase.from('car_models').select('*').order('name'),
      supabase.from('auctions').select('id,title,status,start_price,current_bid,end_at,created_at').order('created_at', { ascending: false }).limit(50),
      supabase.from('blog_posts').select('*').order('created_at', { ascending: false }).limit(50),
    ]);
    if (settingsRes.data?.length) files.push({ path: 'data/site-settings.json', content: JSON.stringify(settingsRes.data, null, 2) });
    if (brandsRes.data?.length)   files.push({ path: 'data/car-brands.json',    content: JSON.stringify(brandsRes.data, null, 2) });
    if (modelsRes.data?.length)   files.push({ path: 'data/car-models.json',    content: JSON.stringify(modelsRes.data, null, 2) });
    if (auctionsRes.data?.length) files.push({ path: 'data/auctions.json',      content: JSON.stringify(auctionsRes.data, null, 2) });
    if (blogRes.data?.length)     files.push({ path: 'data/blog-posts.json',    content: JSON.stringify(blogRes.data, null, 2) });
  } catch { /* continue */ }

  // 5. README
  onProgress('Generating README…', 72);
  files.push({
    path: 'README.md',
    content: [
      '# XYZ Automobiles — v41',
      '',
      `> Snapshot pushed ${new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })} PKT`,
      '',
      "## Pakistan's Premium Luxury Automotive Marketplace",
      '',
      '### Features',
      '- 🚗 Full inventory with advanced search & filtering',
      '- 🔨 Live auction system with real-time bidding & deposits',
      '- 🤖 AI vehicle description generator (Gemini 2.5 Flash)',
      '- 📊 Admin analytics dashboard with CSV / Excel export',
      '- 🏢 Dealership RBAC portal — leads, sales, tasks, analytics',
      '- 🛡️ Supabase Auth + role-based access control',
      '- 🌐 English / Urdu i18n, dark/light theme, PWA-ready',
      '',
      '### Tech Stack',
      '| Layer | Technology |',
      '|-------|-----------|',
      '| Frontend | React 18 + TypeScript + Vite 5 |',
      '| Styling | Tailwind CSS + shadcn/ui |',
      '| Backend | Supabase (Postgres + Auth + Storage + Edge Functions) |',
      '| AI | Gemini 2.5 Flash via Supabase Edge Functions |',
      '| Charts | Recharts |',
      '',
      '### Structure',
      '```',
      'src/',
      '  pages/           25+ page components',
      '  components/      Atomic UI components',
      '  contexts/        Auth · Theme · Compare · i18n',
      '  hooks/           Custom React hooks',
      '  types/           TypeScript definitions',
      'supabase/',
      '  functions/       Edge Functions (AI · GitHub push)',
      'data/              Live DB exports (this snapshot)',
      '```',
      '',
      '---',
      '*Pushed via XYZ Automobiles Admin → GitHub Integration*',
    ].join('\n'),
  });

  onProgress('Files ready!', 80);
  return files;
}

// ─────────────────────────────────────────────────────────────────────────────
// Direct-to-GitHub push using Git Trees API (from the browser — no edge fn)
// ─────────────────────────────────────────────────────────────────────────────
async function pushToGitHub(
  token: string,
  repo: string,
  branch: string,
  commitMsg: string,
  files: { path: string; content: string }[],
  forcePush: boolean,
  onLog: (log: PushLog) => void,
  onProgress: (pct: number) => void,
): Promise<{ commit_sha: string; commit_url: string; files_pushed: number }> {
  // Step 1: Get repo info + resolve branch
  onLog({ step: 'Resolving repository…', ok: true });
  const repoData = await ghFetch(token, `/repos/${repo}`);
  const targetBranch = branch || repoData.default_branch;
  onProgress(3);

  // Step 2: Get HEAD SHA + tree SHA
  let parentSha: string;
  let baseTreeSha: string;
  let isNewBranch = false;
  try {
    const ref = await ghFetch(token, `/repos/${repo}/git/ref/heads/${encodeURIComponent(targetBranch)}`);
    parentSha = ref.object.sha;
    const commit = await ghFetch(token, `/repos/${repo}/git/commits/${parentSha}`);
    baseTreeSha = commit.tree.sha;
    onLog({ step: `Found branch ${targetBranch} @ ${parentSha.slice(0, 7)}`, ok: true });
  } catch (err) {
    const msg = String(err);
    if (msg.includes('404') || msg.includes('Not Found')) {
      // Branch doesn't exist — create from default
      const defaultRef = await ghFetch(token, `/repos/${repo}/git/ref/heads/${encodeURIComponent(repoData.default_branch)}`);
      parentSha = defaultRef.object.sha;
      const commit = await ghFetch(token, `/repos/${repo}/git/commits/${parentSha}`);
      baseTreeSha = commit.tree.sha;
      isNewBranch = true;
      onLog({ step: `Branch ${targetBranch} not found — will create it`, ok: true });
    } else throw err;
  }
  onProgress(8);

  // Step 3: Create blobs in batches of 5
  onLog({ step: `Creating ${files.length} blobs…`, ok: true });
  const BATCH = 5;
  const treeItems: { path: string; mode: string; type: string; sha: string }[] = [];
  let done = 0;

  for (let i = 0; i < files.length; i += BATCH) {
    const batch = files.slice(i, i + BATCH);
    const results = await Promise.all(batch.map(async f => {
      try {
        const blob = await ghFetch(token, `/repos/${repo}/git/blobs`, {
          method: 'POST',
          body: JSON.stringify({ content: toBase64(f.content), encoding: 'base64' }),
        });
        return { path: f.path, sha: blob.sha as string };
      } catch (e) {
        throw new Error(`Blob failed for ${f.path}: ${e instanceof Error ? e.message : e}`);
      }
    }));
    for (const r of results) {
      treeItems.push({ path: r.path, mode: '100644', type: 'blob', sha: r.sha });
    }
    done += batch.length;
    const pct = 8 + (done / files.length) * 60;
    onProgress(pct);
    onLog({ step: `Blobs: ${done}/${files.length}`, ok: true });
  }

  // Step 4: Create tree
  onLog({ step: 'Creating tree…', ok: true });
  const newTree = await ghFetch(token, `/repos/${repo}/git/trees`, {
    method: 'POST',
    body: JSON.stringify({ base_tree: baseTreeSha, tree: treeItems }),
  });
  onProgress(72);

  // Step 5: Create commit
  onLog({ step: 'Creating commit…', ok: true });
  const newCommit = await ghFetch(token, `/repos/${repo}/git/commits`, {
    method: 'POST',
    body: JSON.stringify({
      message: commitMsg,
      tree: newTree.sha,
      parents: [parentSha],
    }),
  });
  onProgress(85);

  // Step 6: Update / create ref
  if (isNewBranch) {
    await ghFetch(token, `/repos/${repo}/git/refs`, {
      method: 'POST',
      body: JSON.stringify({ ref: `refs/heads/${targetBranch}`, sha: newCommit.sha }),
    });
    onLog({ step: `Created branch ${targetBranch}`, ok: true });
  } else if (forcePush) {
    await ghFetch(token, `/repos/${repo}/git/refs/heads/${encodeURIComponent(targetBranch)}`, {
      method: 'PATCH',
      body: JSON.stringify({ sha: newCommit.sha, force: true }),
    });
    onLog({ step: `Force-pushed to ${targetBranch}`, ok: true });
  } else {
    await ghFetch(token, `/repos/${repo}/git/refs/heads/${encodeURIComponent(targetBranch)}`, {
      method: 'PATCH',
      body: JSON.stringify({ sha: newCommit.sha, force: false }),
    });
    onLog({ step: `Updated ${targetBranch}`, ok: true });
  }
  onProgress(100);

  return {
    commit_sha: (newCommit.sha as string).slice(0, 7),
    commit_url: `https://github.com/${repo}/commit/${newCommit.sha}`,
    files_pushed: files.length,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────
export default function AdminGitHub() {
  const [tokenInput, setTokenInput]   = useState('');
  const [repoInput, setRepoInput]     = useState('');
  const [showToken, setShowToken]     = useState(false);
  const [savedToken, setSavedToken]   = useState(() => localStorage.getItem(TOKEN_KEY) ?? '');
  const [savedRepo, setSavedRepo]     = useState(() => localStorage.getItem(REPO_KEY) ?? '');

  const [repo, setRepo]               = useState<RepoInfo | null>(null);
  const [commits, setCommits]         = useState<CommitInfo[]>([]);
  const [branches, setBranches]       = useState<BranchInfo[]>([]);
  const [loadingRepo, setLoadingRepo] = useState(false);
  const [connError, setConnError]     = useState('');
  const [validating, setValidating]   = useState(false);
  const [tokenValid, setTokenValid]   = useState<boolean | null>(null);

  // Push state
  const [pushing, setPushing]         = useState(false);
  const [pushPct, setPushPct]         = useState(0);
  const [pushStatusLabel, setPushStatusLabel] = useState('');
  const [pushLogs, setPushLogs]       = useState<PushLog[]>([]);
  const [pushResult, setPushResult]   = useState<{ commit_sha: string; commit_url: string; files_pushed: number } | null>(null);
  const [pushBranch, setPushBranch]   = useState('main');
  const [commitMsg, setCommitMsg]     = useState('');
  const [forcePush, setForcePush]     = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showLogs, setShowLogs]       = useState(false);
  const [copiedCmd, setCopiedCmd]     = useState<string | null>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  // Package ZIP
  const sourceZip = useSourceZip();

  const isConnected = !!savedToken && !!savedRepo;

  // ── copy helper ──
  const copy = (text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedCmd(id);
      setTimeout(() => setCopiedCmd(null), 2000);
    });
  };

  // ── GitHub fetch helper ──
  const loadRepo = useCallback(async (slug: string, pat: string) => {
    setLoadingRepo(true);
    setConnError('');
    try {
      const [repoData, commitsData, branchData] = await Promise.all([
        ghFetch(pat, `/repos/${slug}`),
        ghFetch(pat, `/repos/${slug}/commits?per_page=15`).catch(() => []),
        ghFetch(pat, `/repos/${slug}/branches?per_page=30`).catch(() => []),
      ]);
      setRepo({
        full_name: repoData.full_name,
        description: repoData.description ?? null,
        html_url: repoData.html_url,
        default_branch: repoData.default_branch,
        stargazers_count: repoData.stargazers_count,
        open_issues_count: repoData.open_issues_count,
        updated_at: repoData.updated_at,
        pushed_at: repoData.pushed_at,
        private: repoData.private,
        language: repoData.language ?? null,
        size: repoData.size ?? 0,
      });
      setCommits((commitsData as any[]).slice(0, 15).map((c: any) => ({
        sha: c.sha.slice(0, 7),
        message: c.commit.message.split('\n')[0],
        author_name: c.commit.author.name,
        author_date: c.commit.author.date,
        html_url: c.html_url,
      })));
      setBranches((branchData as any[]).map((b: any) => ({
        name: b.name, sha: b.commit.sha.slice(0, 7),
      })));
      setPushBranch(repoData.default_branch);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setConnError(msg);
      setRepo(null); setCommits([]); setBranches([]);
    } finally {
      setLoadingRepo(false);
    }
  }, []);

  // ── Validate token ──
  const validateToken = async () => {
    const t = tokenInput.trim();
    if (!t) return;
    setValidating(true);
    setTokenValid(null);
    try {
      const user = await ghFetch(t, '/user');
      setTokenValid(true);
      toast.success(`Token valid — authenticated as ${user.login}`);
    } catch {
      setTokenValid(false);
      toast.error('Invalid token or no internet connection.');
    } finally {
      setValidating(false);
    }
  };

  useEffect(() => {
    if (savedToken && savedRepo) loadRepo(savedRepo, savedToken);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (showLogs) logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [pushLogs, showLogs]);

  // ── Connect ──
  const handleConnect = async () => {
    const t = tokenInput.trim();
    const r = repoInput.trim();
    if (!t) { toast.error('Enter a Personal Access Token.'); return; }
    if (!r || !r.includes('/')) { toast.error('Enter repository as owner/repo.'); return; }
    localStorage.setItem(TOKEN_KEY, t);
    localStorage.setItem(REPO_KEY, r);
    setSavedToken(t);
    setSavedRepo(r);
    setTokenInput('');
    await loadRepo(r, t);
  };

  const handleDisconnect = () => {
    localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(REPO_KEY);
    setSavedToken(''); setSavedRepo('');
    setRepo(null); setCommits([]); setBranches([]);
    setPushResult(null); setTokenValid(null);
    toast.success('Disconnected.');
  };

  // ── Push ──
  const handlePush = async () => {
    if (!savedToken || !savedRepo) { toast.error('No repository connected.'); return; }
    setPushing(true); setPushResult(null); setPushLogs([]);
    setPushPct(0); setPushStatusLabel('Collecting files…');
    setShowLogs(true);

    const addLog = (log: PushLog) => setPushLogs(prev => [...prev, log]);

    try {
      const files = await collectAllFiles((label, pct) => {
        setPushStatusLabel(label);
        setPushPct(pct * 0.8);
      });
      addLog({ step: `Collected ${files.length} files`, ok: true });

      const msg = commitMsg.trim() || `XYZ Automobiles — snapshot ${new Date().toISOString().slice(0, 10)}`;

      const result = await pushToGitHub(
        savedToken,
        savedRepo,
        pushBranch.trim() || repo?.default_branch || 'main',
        msg,
        files,
        forcePush,
        addLog,
        (pct) => setPushPct(80 + pct * 0.2),
      );

      setPushResult(result);
      setPushStatusLabel('Done!');
      toast.success(`✓ Pushed ${result.files_pushed} files → ${pushBranch} (${result.commit_sha})`);
      setTimeout(() => loadRepo(savedRepo, savedToken), 1500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      addLog({ step: 'Push failed', ok: false, detail: msg });
      toast.error(`Push failed: ${msg}`);
      setPushStatusLabel('Failed');
    } finally {
      setPushing(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="p-4 md:p-6 space-y-5 max-w-5xl mx-auto">

      {/* ── Page header ── */}
      <div className="flex items-center gap-3">
        <Github className="w-5 h-5 text-primary" />
        <h1 className="text-xl font-semibold text-balance">GitHub Integration</h1>
      </div>

      {/* ── Connection card ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <LinkIcon className="w-3.5 h-3.5 text-primary" /> Repository Connection
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isConnected ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div>
                    <p className="text-sm font-medium">{savedRepo}</p>
                    <p className="text-xs text-muted-foreground">Connected with Personal Access Token</p>
                  </div>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs"
                    onClick={() => loadRepo(savedRepo, savedToken)} disabled={loadingRepo}>
                    <RefreshCw className={cn('w-3 h-3', loadingRepo && 'animate-spin')} />
                    Refresh
                  </Button>
                  <Button variant="outline" size="sm"
                    className="h-8 gap-1.5 text-xs text-destructive border-destructive/30 hover:bg-destructive/5"
                    onClick={handleDisconnect}>
                    <Trash2 className="w-3 h-3" /> Disconnect
                  </Button>
                </div>
              </div>

              {/* Change repository inline */}
              <details className="group">
                <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground flex items-center gap-1 select-none w-fit">
                  <Settings className="w-3 h-3" /> Change token or repository
                </summary>
                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-normal">New Repository (owner/repo)</Label>
                    <Input placeholder="owner/repo" value={repoInput}
                      onChange={e => setRepoInput(e.target.value)} className="h-9 text-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-normal flex items-center gap-1"><Lock className="w-3 h-3" /> New Token</Label>
                    <div className="flex gap-2">
                      <Input type={showToken ? 'text' : 'password'} placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                        value={tokenInput} onChange={e => setTokenInput(e.target.value)} className="h-9 text-sm flex-1" />
                      <Button variant="ghost" size="sm" className="h-9 w-9 p-0 shrink-0"
                        onClick={() => setShowToken(v => !v)}>
                        {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </Button>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 mt-3 flex-wrap">
                  <Button size="sm" className="h-8 text-xs gap-1.5" onClick={handleConnect}>
                    <Github className="w-3 h-3" /> Update Connection
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5"
                    onClick={validateToken} disabled={validating || !tokenInput.trim()}>
                    {validating ? <Loader2 className="w-3 h-3 animate-spin" /> : <ShieldCheck className="w-3 h-3" />}
                    Validate Token
                    {tokenValid === true && <Check className="w-3 h-3 text-emerald-500" />}
                    {tokenValid === false && <AlertCircle className="w-3 h-3 text-destructive" />}
                  </Button>
                </div>
              </details>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground text-pretty">
                Connect a GitHub repository to view history, manage branches, and push live snapshots of
                your source code and database exports.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-normal">Repository <span className="text-muted-foreground">(owner/repo)</span></Label>
                  <Input placeholder="e.g. acme/xyz-automobiles" value={repoInput}
                    onChange={e => setRepoInput(e.target.value)} className="h-10" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-normal flex items-center gap-1.5">
                    <Lock className="w-3 h-3" /> Personal Access Token
                  </Label>
                  <div className="flex gap-2">
                    <Input type={showToken ? 'text' : 'password'} placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                      value={tokenInput} onChange={e => setTokenInput(e.target.value)} className="h-10 flex-1"
                      onKeyDown={e => e.key === 'Enter' && handleConnect()} />
                    <Button variant="ghost" size="sm" className="h-10 w-10 p-0 shrink-0"
                      onClick={() => setShowToken(v => !v)}>
                      {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Button className="h-9 gap-2 text-sm" onClick={handleConnect}
                  disabled={!tokenInput.trim() || !repoInput.trim()}>
                  <Github className="w-4 h-4" /> Connect Repository
                </Button>
                <Button variant="outline" className="h-9 gap-1.5 text-sm"
                  onClick={validateToken} disabled={validating || !tokenInput.trim()}>
                  {validating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                  Validate Token
                  {tokenValid === true && <Check className="w-3.5 h-3.5 text-emerald-500 ml-1" />}
                  {tokenValid === false && <AlertCircle className="w-3.5 h-3.5 text-destructive ml-1" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Token is stored in this browser only. Generate at{' '}
                <a href="https://github.com/settings/tokens/new?scopes=repo&description=XYZ+Automobiles+Admin"
                  target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  github.com/settings/tokens
                </a>{' '}
                — requires <code className="bg-muted px-1 rounded text-[11px]">repo</code> scope.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Error banner ── */}
      {connError && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 p-3.5 text-sm text-destructive">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-medium">Connection Error</p>
            <p className="text-xs opacity-80">{connError}</p>
          </div>
        </div>
      )}

      {/* ── Push to GitHub ── */}
      {isConnected && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Upload className="w-3.5 h-3.5 text-primary" /> Push to GitHub
              </CardTitle>
              <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs"
                onClick={() => setShowAdvanced(v => !v)}>
                <Settings className="w-3 h-3" />
                {showAdvanced ? 'Hide options' : 'Options'}
                {showAdvanced ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* What gets pushed */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              {[
                { icon: FileCode,    label: 'Source Code',   desc: `${129} TypeScript files` },
                { icon: Database,    label: 'DB Schema',      desc: 'Table structure export' },
                { icon: PackageOpen, label: 'Car Listings',   desc: 'Latest 200 vehicles' },
                { icon: Database,    label: 'Site Data',      desc: 'Settings, blog, auctions' },
              ].map(({ icon: Icon, label, desc }) => (
                <div key={label} className="flex items-start gap-2 p-2.5 rounded-lg border border-border bg-muted/20">
                  <Icon className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium">{label}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Advanced options */}
            {showAdvanced && (
              <div className="space-y-3 border-t border-border pt-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Branch selector */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-normal">Target Branch</Label>
                    <div className="flex gap-2">
                      {branches.length > 0 ? (
                        <Select value={pushBranch} onValueChange={setPushBranch}>
                          <SelectTrigger className="h-9 text-sm flex-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {branches.map(b => (
                              <SelectItem key={b.name} value={b.name}>
                                <span className="flex items-center gap-1.5">
                                  <GitBranch className="w-3 h-3" />
                                  {b.name}
                                  {b.name === repo?.default_branch && <span className="text-[10px] text-muted-foreground">(default)</span>}
                                </span>
                              </SelectItem>
                            ))}
                            <SelectItem value="__new__">
                              <span className="flex items-center gap-1.5 text-primary">
                                <Plus className="w-3 h-3" /> New branch…
                              </span>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input value={pushBranch} onChange={e => setPushBranch(e.target.value)}
                          placeholder="main" className="h-9 text-sm" />
                      )}
                    </div>
                    {pushBranch === '__new__' && (
                      <Input placeholder="Enter new branch name"
                        onChange={e => setPushBranch(e.target.value)} className="h-9 text-sm mt-1.5" />
                    )}
                  </div>
                  {/* Commit message */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-normal">Commit Message <span className="text-muted-foreground">(optional)</span></Label>
                    <Input value={commitMsg} onChange={e => setCommitMsg(e.target.value)}
                      placeholder={`XYZ Automobiles snapshot — ${new Date().toISOString().slice(0, 10)}`}
                      className="h-9 text-sm" />
                  </div>
                </div>
                {/* Force push toggle */}
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="text-xs font-medium">Force Push</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Overwrite remote history — use only if regular push fails with "non-fast-forward"
                    </p>
                  </div>
                  <Switch checked={forcePush} onCheckedChange={setForcePush} />
                </div>
              </div>
            )}

            {/* Progress */}
            {pushing && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    {pushStatusLabel}
                  </span>
                  <span className="font-mono">{Math.round(pushPct)}%</span>
                </div>
                <Progress value={pushPct} className="h-1.5" />
              </div>
            )}

            {/* Push logs */}
            {pushLogs.length > 0 && (
              <div className="space-y-1.5">
                <button className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                  onClick={() => setShowLogs(v => !v)}>
                  <Terminal className="w-3 h-3" />
                  {showLogs ? 'Hide' : 'Show'} push log ({pushLogs.length} steps)
                  {showLogs ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
                {showLogs && (
                  <div className="bg-muted/40 border border-border rounded-lg p-3 max-h-48 overflow-y-auto font-mono text-[11px] space-y-0.5">
                    {pushLogs.map((l, i) => (
                      <div key={i} className={cn('flex items-start gap-1.5', l.ok ? 'text-foreground' : 'text-destructive')}>
                        {l.ok
                          ? <Check className="w-2.5 h-2.5 mt-0.5 shrink-0 text-emerald-500" />
                          : <AlertCircle className="w-2.5 h-2.5 mt-0.5 shrink-0" />}
                        <span>{l.step}</span>
                        {l.detail && <span className="text-muted-foreground ml-1 break-all">{l.detail}</span>}
                      </div>
                    ))}
                    <div ref={logEndRef} />
                  </div>
                )}
              </div>
            )}

            {/* Push result */}
            {pushResult && (
              <div className="flex items-center justify-between gap-3 flex-wrap rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                      Pushed {pushResult.files_pushed} files → {pushBranch}
                    </p>
                    <p className="text-xs font-mono text-emerald-600 dark:text-emerald-500">
                      commit {pushResult.commit_sha}
                    </p>
                  </div>
                </div>
                <a href={pushResult.commit_url} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
                    <ExternalLink className="w-3 h-3" /> View on GitHub
                  </Button>
                </a>
              </div>
            )}

            {/* Push button */}
            <div className="flex gap-2 flex-wrap">
              <Button onClick={handlePush} disabled={pushing} className="h-9 gap-2 text-sm">
                {pushing
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Pushing…</>
                  : <><Zap className="w-4 h-4" /> Push Snapshot Now</>}
              </Button>
              {!pushing && pushLogs.length > 0 && (
                <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs"
                  onClick={() => { setPushLogs([]); setPushResult(null); }}>
                  <RotateCcw className="w-3 h-3" /> Clear
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Package & Upload ZIP ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <FolderArchive className="w-3.5 h-3.5 text-primary" /> Package Source ZIP
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground text-pretty leading-relaxed">
            Build a live ZIP snapshot of this project — includes all car listings, brands, models, blog posts,
            auctions, site settings and a Supabase schema overview. Download it immediately or upload it to
            Supabase Storage so the public footer link stays current.
          </p>

          {/* What's included list */}
          <div className="grid grid-cols-2 gap-1.5">
            {[
              'Car listings (up to 500)',
              'Car brands & models',
              'Blog posts & auctions',
              'Site settings & theme',
              'Schema snapshot (SQL)',
              'Source file manifest',
              'README.md',
              '129+ TypeScript paths',
            ].map(item => (
              <div key={item} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                {item}
              </div>
            ))}
          </div>

          <Separator />

          {/* Download button */}
          <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
            <Button
              onClick={async () => {
                try {
                  await sourceZip.download();
                  toast.success('Source ZIP downloaded successfully!');
                } catch {
                  toast.error('Download failed — check console for details.');
                }
              }}
              disabled={sourceZip.downloading}
              className="h-9 gap-2 text-sm"
            >
              {sourceZip.downloading
                ? <><Loader2 className="w-4 h-4 animate-spin" />{sourceZip.progress || 'Building…'}</>
                : <><PackageOpen className="w-4 h-4" /> Download ZIP Now</>}
            </Button>
            <p className="text-[11px] text-muted-foreground">
              Builds instantly from live database — always up to date
            </p>
          </div>

          {/* Upload to Storage */}
          <div className="rounded-lg border border-border bg-muted/20 p-3.5 space-y-2.5">
            <p className="text-xs font-medium">Upload to Supabase Storage</p>
            <p className="text-[11px] text-muted-foreground text-pretty leading-relaxed">
              Download the ZIP first, then upload it via Admin → Settings → Source Download URL, or use the
              Supabase dashboard Storage browser to upload to{' '}
              <code className="bg-background px-1 rounded text-[10px]">brand-assets/source/</code>.
              Paste the public URL into Settings to activate the footer download link.
            </p>
            <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" asChild>
              <a href="/admin/settings" target="_blank" rel="noopener noreferrer">
                <Settings className="w-3 h-3" /> Open Settings
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ── Git Remote Setup ── */}
      {isConnected && repo && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 text-primary" /> Git Remote Commands
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground text-pretty">
              Run these in your project directory to set up the remote and push all local commits:
            </p>
            {[
              { id: 'add',   label: '1. Add remote',
                cmd: `git remote add origin https://github.com/${savedRepo}.git` },
              { id: 'push',  label: `2. Push to ${repo.default_branch}`,
                cmd: `git push -u origin HEAD:${repo.default_branch}` },
              { id: 'token', label: '3. Push with token (private repos)',
                cmd: `git remote set-url origin https://YOUR_TOKEN@github.com/${savedRepo}.git && git push -u origin HEAD:${repo.default_branch}` },
              { id: 'force', label: '4. Force push (if history diverged)',
                cmd: `git push --force origin HEAD:${repo.default_branch}` },
            ].map(({ id, label, cmd }) => (
              <div key={id} className="space-y-1">
                <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 min-w-0 text-[11px] bg-muted rounded-md px-2.5 py-1.5 font-mono overflow-x-auto whitespace-nowrap border border-border block">
                    {cmd}
                  </code>
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0 shrink-0"
                    onClick={() => copy(cmd, id)} title="Copy">
                    {copiedCmd === id
                      ? <Check className="w-3 h-3 text-emerald-500" />
                      : <Copy className="w-3 h-3 text-muted-foreground" />}
                  </Button>
                </div>
              </div>
            ))}
            <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/30 border border-border/60 mt-1">
              <Info className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Replace <code className="bg-background px-1 rounded">YOUR_TOKEN</code> with your PAT.
                Token requires <code className="bg-background px-1 rounded">repo</code> scope.
                Generate at{' '}
                <a href="https://github.com/settings/tokens/new?scopes=repo"
                  target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  github.com/settings/tokens
                </a>.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Repo overview ── */}
      {(loadingRepo || repo) && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Github className="w-3.5 h-3.5 text-primary" /> Repository Overview
              </CardTitle>
              {repo && (
                <a href={repo.html_url} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" className="h-7 gap-1.5 text-xs">
                    <ExternalLink className="w-3 h-3" /> Open
                  </Button>
                </a>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {loadingRepo && !repo ? (
              <div className="space-y-2">
                <Skeleton className="h-5 w-48 bg-muted" />
                <Skeleton className="h-4 w-80 bg-muted" />
              </div>
            ) : repo ? (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{repo.full_name}</span>
                    <Badge variant={repo.private ? 'outline' : 'secondary'} className="text-[10px] gap-1">
                      {repo.private && <Lock className="w-2.5 h-2.5" />}
                      {repo.private ? 'Private' : 'Public'}
                    </Badge>
                    {repo.language && <Badge variant="secondary" className="text-[10px]">{repo.language}</Badge>}
                  </div>
                  {repo.description && (
                    <p className="text-xs text-muted-foreground mt-1 text-pretty">{repo.description}</p>
                  )}
                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    Pushed {new Date(repo.pushed_at).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
                    {' · '}{repo.size} KB
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { val: repo.stargazers_count, label: 'Stars' },
                    { val: repo.open_issues_count, label: 'Issues' },
                    { val: branches.length, label: 'Branches' },
                  ].map(({ val, label }) => (
                    <div key={label} className="text-center py-2 rounded-lg bg-muted/30 border border-border">
                      <div className="text-lg font-semibold">{val}</div>
                      <div className="text-[11px] text-muted-foreground">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}

      {/* ── Branches + Commits ── */}
      {repo && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Branches */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <GitFork className="w-3.5 h-3.5 text-primary" /> Branches ({branches.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1.5">
                {branches.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No branches found.</p>
                ) : branches.map(b => (
                  <div key={b.name} className={cn(
                    'flex items-center justify-between px-2.5 py-2 rounded-lg border text-xs',
                    b.name === repo.default_branch ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/10',
                  )}>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <GitBranch className="w-3 h-3 text-muted-foreground shrink-0" />
                      <span className="truncate font-medium">{b.name}</span>
                      {b.name === repo.default_branch && (
                        <Badge className="text-[9px] h-3.5 px-1">default</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <code className="font-mono text-[10px] text-muted-foreground">{b.sha}</code>
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0"
                        onClick={() => { setPushBranch(b.name); setShowAdvanced(true); toast.success(`Target set to ${b.name}`); }}
                        title="Push to this branch">
                        <Upload className="w-2.5 h-2.5 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Commits */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <GitCommit className="w-3.5 h-3.5 text-primary" /> Recent Commits
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2.5">
                {commits.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No commits found.</p>
                ) : commits.map((c, i) => (
                  <div key={c.sha}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <code className="text-[10px] bg-muted px-1.5 py-0.5 rounded font-mono mt-0.5 shrink-0">
                          {c.sha}
                        </code>
                        <div className="min-w-0">
                          <p className="text-xs font-medium leading-snug line-clamp-2 text-balance">{c.message}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {c.author_name} · {new Date(c.author_date).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                      </div>
                      <a href={c.html_url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                        <ExternalLink className="w-3 h-3 text-muted-foreground hover:text-primary mt-0.5" />
                      </a>
                    </div>
                    {i < commits.length - 1 && <Separator className="mt-2.5" />}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
