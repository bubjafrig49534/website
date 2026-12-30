const $ = (id) => document.getElementById(id);

// Year in the footer
$('year').textContent = new Date().getFullYear();

// Dark mode button. The choice is saved in a cookie that marchummel.com and blog.marchummel.com
// share; applyMode, in each page's <head>, reads it.
const cookieScope = location.hostname.endsWith('marchummel.com') ? '; domain=marchummel.com; secure' : '';
const showMode = () => $('invert').setAttribute('aria-pressed', document.documentElement.dataset.mode === 'dark');
showMode();
$('invert').addEventListener('click', () => {
  const next = document.documentElement.dataset.mode === 'dark' ? 'light' : 'dark';
  document.cookie = `mode=${next}; path=/; max-age=31536000; samesite=lax${cookieScope}`;
  document.documentElement.dataset.mode = next;
  showMode();
});
// Going back to a page the browser kept in memory: pick up a change made since
addEventListener('pageshow', (e) => { if (e.persisted) { applyMode(); showMode(); } });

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

// Contact form. Sends through Formspree without leaving the page. If this script
// doesn't run, the form still posts to Formspree the normal way.
const form = $('contactForm');
if (form) {
  const status = $('contactStatus');
  const topics = {
    riff: 'I\u2019d like the password for the Riff demo.',
    supply: 'I\u2019d like a walkthrough of Home Supply Predictor.',
  };
  const topic = topics[new URLSearchParams(location.search).get('about')];
  if (topic && !form.message.value) form.message.value = topic + '\n\n';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    status.textContent = 'Sending\u2026';
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      form.hidden = $('contactIntro').hidden = true;
      status.textContent = 'Sent. Thanks, I\u2019ll get back to you.';
      status.focus();
    } catch {
      status.textContent = 'That didn\u2019t send. Try again, or message me on LinkedIn.';
    }
    button.disabled = false;
  });
}
