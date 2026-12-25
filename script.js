const $ = (id) => document.getElementById(id);

// Year in the footer
$('year').textContent = new Date().getFullYear();

// Black/white switch (the saved choice is applied in each page's <head>)
$('invert').addEventListener('click', () => {
  const next = document.documentElement.dataset.mode === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.mode = next;
  try { localStorage.setItem('mode', next); } catch {}
});

// Latest blog post. Reads the blog's public feed on every visit, so a new post
// shows up here by itself. If the feed can't be reached, the post written into
// index.html stays.
async function latestPost() {
  const link = $('postLink');
  if (!link) return;
  const res = await fetch('https://blog.marchummel.com/feed.json', { cache: 'no-cache' });
  if (!res.ok) return;
  const { items = [] } = await res.json();
  const post = items
    .filter((p) => p.date_published && /^https:\/\/blog\.marchummel\.com\//.test(p.url))
    .sort((a, b) => new Date(b.date_published) - new Date(a.date_published))[0];
  if (!post) return;

  const doc = new DOMParser().parseFromString(post.content_html || '', 'text/html');
  const paras = [...doc.querySelectorAll('p')].map((p) => p.textContent.trim()).filter(Boolean);
  const body = (paras.join(' ') || doc.body.textContent).replace(/\s+/g, ' ').trim();
  const clip = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n)).replace(/[\s.,;:]+$/, '') + '…');
  const [y, m, d] = post.date_published.slice(0, 10).split('-').map(Number);

  // Short micro.blog posts have no title, so their opening words stand in
  link.textContent = post.title || clip(body, 80) || 'New post';
  link.href = $('postRead').href = post.url;
  $('postText').textContent = post.title || body.length > 80 ? clip(body, 230) : '';
  $('postDate').textContent = new Date(y, m - 1, d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  $('postDate').dateTime = post.date_published;
}
latestPost().catch(() => {});
