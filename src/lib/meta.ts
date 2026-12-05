/**
 * Facts read from the source at build time: GitHub stars, PyPI version.
 * Never hard-coded in copy; when a source is unreachable the fact is simply left out.
 */
const TIMEOUT = 5000;
const memo = new Map<string, Promise<unknown>>();

async function getJSON(url: string, headers: Record<string, string> = {}): Promise<any | undefined> {
  if (!memo.has(url)) {
    memo.set(
      url,
      fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT) })
        .then((r) => (r.ok ? r.json() : undefined))
        .catch(() => undefined),
    );
  }
  return memo.get(url);
}

export async function githubStars(repo?: string): Promise<number | undefined> {
  if (!repo) return undefined;
  const token = process.env.GITHUB_TOKEN;
  const data = await getJSON(`https://api.github.com/repos/${repo}`, {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'pavlukhinlab-site-build',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });
  return typeof data?.stargazers_count === 'number' ? data.stargazers_count : undefined;
}

export async function pypiVersion(name?: string): Promise<string | undefined> {
  if (!name) return undefined;
  const data = await getJSON(`https://pypi.org/pypi/${name}/json`);
  return typeof data?.info?.version === 'string' ? data.info.version : undefined;
}

/** Extra facts for a label's medium line, e.g. ["PyPI 0.4.1", "27 stars"]. */
export async function sourceFacts(data: { repo?: string; pypi?: string }): Promise<string[]> {
  const [version, stars] = await Promise.all([pypiVersion(data.pypi), githubStars(data.repo)]);
  const facts: string[] = [];
  if (version) facts.push(`PyPI ${version}`);
  if (stars) facts.push(`${stars} ${stars === 1 ? 'star' : 'stars'}`);
  return facts;
}
