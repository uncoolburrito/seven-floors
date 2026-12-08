/** Plain paper-and-ink footnotes page at /world/notes/. */
import '../styles/base.css';
import { appPath, LONG_READ_URL } from '../config';
import { footnotes } from '../content/notes.en';
import { words } from '../content/words.en';

const root = document.getElementById('notes-root');
if (root) {
  const page = document.createElement('main');
  page.className = 'prose-page';

  const nav = document.createElement('div');
  const back = document.createElement('a');
  back.className = 'plain-link';
  back.href = appPath('');
  back.textContent = `← ${words.notes_back}`;
  nav.appendChild(back);

  const title = document.createElement('h1');
  title.className = 'title-heading';
  title.textContent = words.notes_title;

  page.append(nav, title);

  for (const n of footnotes) {
    const item = document.createElement('article');
    item.className = 'note-item';

    const h = document.createElement('div');
    h.className = 'note-heading';
    h.textContent = `${n.number}. ${n.heading}`;

    const p = document.createElement('div');
    p.textContent = n.body;

    item.append(h, p);
    if (n.longRef && LONG_READ_URL) {
      const link = document.createElement('a');
      link.className = 'plain-link';
      link.href = LONG_READ_URL;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = `${words.hud_long}: ${n.longRef}`;
      item.appendChild(link);
    }
    page.appendChild(item);
  }

  root.appendChild(page);
}
