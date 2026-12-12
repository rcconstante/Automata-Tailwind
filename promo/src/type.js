// Kinetic DOM typography + chapter progress pill rendered razor-sharp over WebGL.
import { clamp, seg, eoe, eie, eio } from './util.js';

const root = () => document.getElementById('type');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const words = s => s.split(/\s+/).filter(Boolean).map(w => `<span class="word">${esc(w)}</span>`);
function lineHTML(text, accent) {
  if (!accent || !text.includes(accent)) return words(text).join(' ');
  const a = text.indexOf(accent), b = a + accent.length;
  let post = text.slice(b), tail = '';
  if (post && !/^\s/.test(post)) { tail = post.match(/^\S+/)[0]; post = post.slice(tail.length); }
  const acc = `<span class="word"><span class="accent">${esc(accent)}</span>${esc(tail)}</span>`;
  return [...words(text.slice(0, a)), acc, ...words(post)].join(' ');
}

export class Title {
  constructor(o) {
    this.o = o;
    const el = document.createElement('div');
    el.className = 'blk' + (o.dark ? ' dark' : '');
    el.style.left = o.x + 'px'; el.style.top = o.y + 'px';
    if (o.align === 'center') { el.style.transform = 'translateX(-50%)'; el.style.textAlign = 'center'; }
    let html = '';
    if (o.eyebrow) html += `<div class="eyebrow" style="${o.align === 'center' ? 'justify-content:center;' : ''}margin-bottom:24px"><span class="rule"></span><span class="eb">${esc(o.eyebrow)}</span></div>`;
    html += `<div class="headline ${o.size || ''}">` + o.lines.map(l => `<span class="line">${lineHTML(l, o.accent)}</span>`).join('') + '</div>';
    if (o.tagline) {
      html += `<div class="tagline" style="margin-top:28px">${o.tagline.split(/\s+/).map(w => `<span class="tw" style="display:inline-block">${esc(w)}</span>`).join(' ')}</div>`;
    }
    if (o.pill) {
      html += `<div style="margin-top:40px;display:flex;justify-content:${o.align === 'center' ? 'center' : 'flex-start'}"><span class="pill">${esc(o.pill)}</span></div>`;
    }
    if (o.scrim) {
      const c = o.dark ? 'rgba(6,10,18,.82)' : 'rgba(255,255,255,.92)';
      const m = o.dark ? 'rgba(6,10,18,.45)' : 'rgba(255,255,255,.6)';
      html = `<div class="scrim" style="position:absolute;inset:-90px -180px -90px -140px;z-index:-1;background:radial-gradient(ellipse at 42% 52%, ${c} 0%, ${m} 45%, rgba(255,255,255,0) 74%)"></div>` + html;
    }
    el.innerHTML = html; root().appendChild(el);
    this.el = el; this.scrim = el.querySelector('.scrim');
    this.words = [...el.querySelectorAll('.headline .word')];
    this.rules = [...el.querySelectorAll('.rule')];
    this.eyebrowEl = el.querySelector('.eyebrow');
    this.eb = el.querySelector('.eb');
    this.tws = [...el.querySelectorAll('.tw')];
    this.pill = el.querySelector('.pill');
  }

  set(t, { tin, tout = 1e9, ttag = tin + .9, tpill = tin + 1.8, drift = 0 }) {
    const vis = t > tin - .01 && t < tout + 1.1;
    this.el.style.display = vis ? 'block' : 'none';
    this.visible = vis && t > tin + .1 && t < tout;
    this.t = t; this.w = { tin, tout, ttag, tpill };
    if (!vis) return;
    const o = this.o;
    const kIn = seg(t, tin, tin + .45);
    for (const r of this.rules) r.style.transform = `scale(${eoe(kIn)})`;
    if (this.eyebrowEl) {
      const k = eoe(seg(t, tin + .04, tin + .55)), ko = eie(seg(t, tout, tout + .38));
      this.eyebrowEl.style.opacity = String(k * (1 - ko));
      this.eyebrowEl.style.transform = `translateY(${(1 - k) * 14 - ko * 12}px)`;
    }
    if (this.eb) {
      const k = eoe(seg(t, tin + .06, tin + .6)), ko = eie(seg(t, tout, tout + .42));
      this.eb.style.opacity = k * (1 - ko);
      this.eb.style.transform = `translateX(${(1 - k) * -20}px)`;
    }
    this.words.forEach((w, i) => {
      const a = tin + .1 + i * .07, k = eoe(seg(t, a, a + .82));
      const b = tout + i * .03, ko = eie(seg(t, b, b + .45));
      const y = (1 - k) * 112 - ko * 112;
      w.style.transform = `translate3d(0,${y}%,0) rotate(${(1 - k) * 3.5}deg)`;
      w.style.opacity = Math.min(1, k * 1.6) * (1 - ko * .35);
    });
    this.tws.forEach((w, i) => {
      const a = ttag + i * (this.o.tstep ?? .14), k = eoe(seg(t, a, a + .65));
      const ko = eie(seg(t, tout + i * .04, tout + .45 + i * .04));
      w.style.transform = `translate3d(0,${(1 - k) * 34 - ko * 24}px,0)`;
      w.style.opacity = k * (1 - ko);
      w.style.filter = k < 1 ? `blur(${(1 - k) * 6}px)` : 'none';
    });
    if (this.pill) {
      const k = eoe(seg(t, tpill, tpill + .72)), ko = eie(seg(t, tout, tout + .38));
      this.pill.style.opacity = k * (1 - ko);
      this.pill.style.transform = `translateY(${(1 - k) * 24}px) scale(${.94 + .06 * k})`;
    }
    if (this.scrim) this.scrim.style.opacity = eio(seg(t, tin - .2, tin + .45)) * (1 - eio(seg(t, tout + .05, tout + .75)));
    const sc = 1 + drift * clamp((t - tin) / 6);
    this.el.style.transform = (o.align === 'center' ? 'translateX(-50%) ' : '') + `scale(${sc})`;
    this.el.style.transformOrigin = o.align === 'center' ? '50% 50%' : '0% 50%';
  }

  pieces(t, w) {
    const out = [];
    const rect = els => {
      const rs = els.filter(Boolean).map(e => e.getBoundingClientRect());
      if (!rs.length) return { x0: 0, y0: 0, x1: 0, y1: 0 };
      return { x0: Math.min(...rs.map(r => r.left)), y0: Math.min(...rs.map(r => r.top)), x1: Math.max(...rs.map(r => r.right)), y1: Math.max(...rs.map(r => r.bottom)) };
    };
    const o = this.o, head = [o.eyebrow, ...o.lines].filter(Boolean).join(' / ');
    if (t > w.tin + .05 && t < w.tout) out.push({ id: 'head', text: head, ...rect([this.el.querySelector('.eyebrow'), this.el.querySelector('.headline')]) });
    if (o.tagline && t > w.ttag + .05 && t < w.tout) out.push({ id: 'tag', text: o.tagline, ...rect([this.el.querySelector('.tagline')]) });
    if (o.pill && t > w.tpill + .05 && t < w.tout) out.push({ id: 'pill', text: o.pill, ...rect([this.pill]) });
    return out;
  }
}

export class Chapter {
  constructor() {
    const el = document.createElement('div'); el.className = 'blk chapter'; el.style.left = '68px'; el.style.bottom = '56px';
    el.innerHTML = '<span class="num"></span><span class="nm"></span><span class="bar"><i></i></span>';
    root().appendChild(el);
    this.el = el; this.num = el.querySelector('.num'); this.nm = el.querySelector('.nm'); this.bar = el.querySelector('i');
  }
  set(num, name, k, show, dark) {
    this.el.style.display = show > .01 ? 'flex' : 'none';
    if (show <= .01) return;
    this.num.textContent = num; this.nm.textContent = name;
    this.bar.style.transform = `scaleX(${clamp(k)})`;
    this.el.style.opacity = show;
    this.el.style.transform = `translateY(${(1 - show) * 18}px)`;
    this.el.classList.toggle('dark', !!dark);
  }
}
