/**
 * github-git-push — Validate GitHub PAT scope and list user repos.
 * The browser handles all Git Tree API calls directly.
 *
 * GET ?token=xxx  →  { login, repos: [{ full_name, private, default_branch }] }
 */
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get('token') ?? (await req.json().catch(() => ({}))).token;

    if (!token) {
      return new Response(JSON.stringify({ error: 'token required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const ghHeaders = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };

    const [userRes, reposRes] = await Promise.all([
      fetch('https://api.github.com/user', { headers: ghHeaders }),
      fetch('https://api.github.com/user/repos?per_page=30&sort=updated', { headers: ghHeaders }),
    ]);

    if (!userRes.ok) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const user = await userRes.json();
    const repos = reposRes.ok ? await reposRes.json() : [];

    return new Response(JSON.stringify({
      login: user.login,
      avatar_url: user.avatar_url,
      repos: (repos as any[]).map((r: any) => ({
        full_name: r.full_name,
        private: r.private,
        default_branch: r.default_branch,
        updated_at: r.updated_at,
        html_url: r.html_url,
      })),
    }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: unknown) {
    return new Response(JSON.stringify({ error: (err instanceof Error) ? err.message : 'Error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
