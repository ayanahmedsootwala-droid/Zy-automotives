/**
 * github-push — Lightweight proxy that validates a GitHub PAT and
 * returns repository metadata. The actual Git Trees API push is now
 * done directly from the browser (no edge function timeout risk).
 *
 * POST { token, repo } → { valid, login, repo_info }
 */
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const { token, repo } = await req.json() as { token?: string; repo?: string };
    if (!token) {
      return new Response(JSON.stringify({ error: 'token is required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const ghHeaders = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'XYZ-Automobiles/1.0',
    };

    // Validate token
    const userRes = await fetch('https://api.github.com/user', { headers: ghHeaders });
    if (!userRes.ok) {
      const body = await userRes.text();
      return new Response(JSON.stringify({ valid: false, error: `GitHub ${userRes.status}: ${body}` }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const user = await userRes.json();

    let repoInfo = null;
    if (repo) {
      const repoRes = await fetch(`https://api.github.com/repos/${repo}`, { headers: ghHeaders });
      if (repoRes.ok) repoInfo = await repoRes.json();
    }

    return new Response(JSON.stringify({
      valid: true,
      login: user.login,
      avatar_url: user.avatar_url,
      repo_info: repoInfo ? {
        full_name: repoInfo.full_name,
        default_branch: repoInfo.default_branch,
        private: repoInfo.private,
        html_url: repoInfo.html_url,
      } : null,
    }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
