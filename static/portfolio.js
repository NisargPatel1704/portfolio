'use strict';

const copy = document.querySelector('#copy');
const feedback = document.querySelector('#feedback');
if (navigator.clipboard?.writeText) {
  copy.hidden = false;
  let reset;
  copy.addEventListener('click', async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(document.querySelector('#email').textContent.trim());
      feedback.textContent = 'Email address copied.';
    } catch {
      feedback.textContent = 'Select the address to copy it manually.';
    }
    reset = setTimeout(() => { feedback.textContent = ''; }, 4500);
  });
}

// Treat the feed as untrusted text. Keep the server-rendered list on failure.
async function refreshArticles() {
  const list = document.querySelector('#articles');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch('/api/medium-posts', { signal: controller.signal });
    if (!response.ok) return;
    const { posts } = await response.json();
    if (!Array.isArray(posts)) return;

    const articles = new Map();
    const format = new Intl.DateTimeFormat('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'
    });
    for (const post of posts) {
      if (!post?.published || typeof post.title !== 'string' || !post.title.trim()) continue;
      const date = new Date(post.published);
      if (Number.isNaN(date.valueOf())) continue;
      let url;
      try { url = new URL(post.link); } catch { continue; }
      if (url.origin !== 'https://medium.com' || url.username || url.password ||
          !url.pathname.startsWith('/@nisargpatel24880/')) continue;

      const row = list.firstElementChild.cloneNode(true);
      const time = row.querySelector('time');
      time.dateTime = date.toISOString().slice(0, 10);
      time.textContent = format.format(date);
      row.querySelector('a').href = url.origin + url.pathname;
      row.querySelector('span').textContent = post.title.trim();
      articles.set(url.pathname, row);
      if (articles.size === 3) break;
    }
    if (articles.size === 3 && !list.contains(document.activeElement)) {
      list.replaceChildren(...articles.values());
    }
  } catch {
    // The links in the template work without a feed or JavaScript.
  } finally {
    clearTimeout(timeout);
  }
}

refreshArticles();
