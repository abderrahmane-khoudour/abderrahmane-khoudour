import fs from 'node:fs';
const cfg = JSON.parse(fs.readFileSync('profile/config.json'));
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log('No GITHUB_TOKEN: skipping fetch.'); process.exit(0); }
const query = `query($u:String!,$c:String){user(login:$u){followers{totalCount}
 pullRequests{totalCount} issues{totalCount}
 contributionsCollection{totalCommitContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
 repositories(first:100,after:$c,ownerAffiliations:OWNER,isFork:false,privacy:PUBLIC){totalCount pageInfo{hasNextPage endCursor}
  nodes{stargazerCount languages(first:10){edges{size node{name color}}}}}}}`;
let cursor = null, user, stars = 0; const langs = {};
do {
  const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { Authorization: `bearer ${token}` }, body: JSON.stringify({ query, variables: { u: cfg.username, c: cursor } }) });
  const j = await r.json();
  if (!r.ok || j.errors) throw new Error(JSON.stringify(j.errors || j));
  user = j.data.user;
  for (const n of user.repositories.nodes) {
    stars += n.stargazerCount;
    for (const { size, node } of n.languages.edges) (langs[node.name] ??= { size: 0, color: node.color }).size += size;
  }
  cursor = user.repositories.pageInfo.hasNextPage ? user.repositories.pageInfo.endCursor : null;
} while (cursor);
const c = user.contributionsCollection;
fs.mkdirSync('profile/data', { recursive: true });
fs.writeFileSync('profile/data/github.json', JSON.stringify({
  commits: c.totalCommitContributions, prs: user.pullRequests.totalCount, issues: user.issues.totalCount,
  stars, repos: user.repositories.totalCount, followers: user.followers.totalCount,
  total: c.contributionCalendar.totalContributions,
  days: c.contributionCalendar.weeks.flatMap(w => w.contributionDays.map(d => [d.date, d.contributionCount])),
  langs: Object.entries(langs).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.size - a.size),
}));
console.log('Saved profile/data/github.json');
