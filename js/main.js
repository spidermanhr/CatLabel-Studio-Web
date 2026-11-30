import { SYMBOLS, cleanSvg, encodeSvg, symbolSvg, imageUri } from './vector_graphics.js';
import { TYPES as QR_TYPES, payload as qrPayload, qrValue } from './qr_payload.js';
import { readSpreadsheet } from './tabular.js';
import { patterns } from './patterns.js';
import { QRCode } from '../qr.js';
const $ = (id) => document.getElementById(id), clone = (x) => JSON.parse(JSON.stringify(x)), esc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VERSION = '0.4.29 Public Beta';
const DEFAULT = { pw: 210, ph: 297, w: 63.5, h: 33.9, left: 7, top: 12, gx: 2.5, gy: 0, cols: 3, rows: 8 };
let multi = new Set();
let p = null, name = 'Untitled.catlabel', selected = -1, tool = 'select', preview = false, page = 0, zoom = 1, history = [], future = [], clip = null, drag = null, dirty = false, seq = 0, sharedSlot = 0, lastIndividual = 1;
const paperFields = { pw: 'Paper width', ph: 'Paper height', w: 'Label width', h: 'Label height', left: 'Left margin', top: 'Top margin', gx: 'Horizontal gap', gy: 'Vertical gap', cols: 'Columns', rows: 'Rows' };
const tools = { select: ['↖', 'Selection (V)'], zoom: ['⊕', 'Zoom (Z)'], hand: ['✋', 'Pan (H)'], text: ['T', 'Text'], image: ['▧', 'Image'], symbol: ['☆', 'Shapes & Symbols'], barcode: ['▥', 'Code 128'], qr: ['▦', 'QR code'], rect: ['□', 'Rectangle'], ellipse: ['○', 'Ellipse'], line: ['╱', 'Line'], delete: ['×', 'Delete'] };
function _b0() {
    history.push(clone(p));
    if (history.length > 100)
        history.shift();
    future = [];
    dirty = true;
}
function _b1() {
    if (history.length) {
        future.push(clone(p));
        p = history.pop();
        selected = -1;
        multi.clear();
        _b17();
    }
}
function _b2() {
    if (future.length) {
        history.push(clone(p));
        p = future.pop();
        selected = -1;
        multi.clear();
        _b17();
    }
}
let cutGuides = false, cutDarkness = 35, cutWidth = .15;
let packSelected = false;
let sourcePage = 0, selectedOnly = false, oneSheet = false, outputCopies = 1;
function _b3() { return Math.max(1, Math.ceil(_bc().length / cap())); }
function _b4() { return new Map(_bc().map((_, i) => [i, i])); }
function _b5() {
    const total = _b3();
    if (printScope === 1)
        return [Math.min(sourcePage, total - 1)];
    if (printScope === 0)
        return Array.from({ length: total }, (_, i) => i);
    const result = new Set();
    for (const part of printRange.split(',')) {
        const m = part.match(/^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/);
        if (!m)
            throw Error('Invalid page range. Use 1,3-5.');
        const a = +m[1], b = +(m[2] || m[1]);
        if (a < 1 || b < a || b > total)
            throw Error('Page range is outside the document.');
        for (let n = a; n <= b; n++)
            result.add(n - 1);
    }
    return [...result].sort((a, b) => a - b);
}
function _b6() {
    const m = new Map(), c = cap(), len = _bc().length;
    let pos = p.start - 1;
    let outPage = 0;
    for (const pg of _b5()) {
        const ids = Array.from({ length: Math.max(0, Math.min(c, len - pg * c)) }, (_, i) => pg * c + i).filter(i => !selectedOnly || printSelection.has(i));
        if (!ids.length)
            continue;
        if (packSelected) {
            for (const i of ids) {
                while (pos < c && p.skip.includes(pos))
                    pos++;
                m.set(pos++, i);
            }
        }
        else {
            for (const i of ids)
                m.set(outPage * c + i % c, i);
            outPage++;
        }
    }
    const n = m.size ? Math.floor(Math.max(...m.keys()) / c) + 1 : 0;
    return { m, n, count: m.size, total: n * outputCopies };
}
function _b7() {
    try {
        return _b6();
    }
    catch {
        return { m: new Map(), n: 0, count: 0, total: 0 };
    }
}
function _b8() { return packSelected; }
function _b9() { return preview && !selectPrint; }
function _ba() {
    try {
        const a = _b6();
        if (!a.count)
            return 'No labels selected.';
        if (oneSheet && a.total !== 1)
            return 'One sheet only: reduce selection or copies.';
        if (a.total > 500)
            return 'Print limit: 500 sheets.';
        return '';
    }
    catch (e) {
        return e.message;
    }
}
let printScope = 1, printRange = "", selectPrint = false, printSelection = new Set();
function cap() { return p.paper.cols * p.paper.rows; }
function _bc() {
    if (!p.data.length)
        return Array.from({ length: Math.min(100000, p.copies) }, () => ({}));
    const a = [];
    for (const r of p.data) {
        let raw = r.Quantity ?? r['Količina'] ?? r.Kolicina ?? 1;
        let n = String(raw).trim() === '' ? 1 : Number(raw);
        if (!Number.isInteger(n))
            n = 1;
        for (let i = 0; i < Math.max(0, n) && a.length < 100000; i++)
            a.push(r);
    }
    return a;
}
function _bd(i) { return p.overrides[String(i)] ?? p.master; }
function _be() { return p.target ? _bd(p.target - 1) : p.master; }
function _bf() {
    if (p.target === 0)
        return p.master;
    const key = String(p.target - 1);
    if (!Object.hasOwn(p.overrides, key))
        p.overrides[key] = clone(p.master);
    return p.overrides[key];
}
function _bg(packed = false) { return packed ? _b7().m : _b4(); }
function _bh() { return selectPrint ? _b3() : Math.max(1, _b7().n); }
function _bi() { return !preview && p.target === 0; }
function _bj() { const d = p.paper; return _bi() ? { w: d.w, h: d.h } : { w: d.pw, h: d.ph }; }
function pos(i, print = false) {
    const d = p.paper;
    if (!print && _bi())
        return { x: 0, y: 0 };
    return { x: d.left + i % d.cols * (d.w + d.gx) + (print ? p.dx : 0), y: d.top + Math.floor(i / d.cols) * (d.h + d.gy) + (print ? p.dy : 0) };
}
function _bl(d) { return Object.keys(DEFAULT).every(k => Number.isFinite(d[k])) && ['pw', 'ph', 'w', 'h', 'cols', 'rows'].every(k => d[k] > 0) && ['left', 'top', 'gx', 'gy'].every(k => d[k] >= 0) && Number.isInteger(d.cols) && Number.isInteger(d.rows) && d.cols <= 100 && d.rows <= 100 && d.pw <= 2000 && d.ph <= 2000 && d.left + d.cols * d.w + (d.cols - 1) * d.gx <= d.pw + .001 && d.top + d.rows * d.h + (d.rows - 1) * d.gy <= d.ph + .001; }
function _bm(v, n) {
    printSelection.clear();
    packSelected = !!(v.start > 1 || v.skip?.length);
    printScope = 1;
    printRange = "";
    selectPrint = false;
    sourcePage = 0;
    selectedOnly = false;
    oneSheet = false;
    outputCopies = 1;
    if (!v || !_bl(v.paper) || !Array.isArray(v.master) || v.version !== 1)
        throw Error('Unsupported or invalid CatLabel project');
    p = { target: 0, overrides: {}, data: [], skip: [], copies: 24, start: 1, dx: 0, dy: 0, ...v };
    name = n;
    selected = -1;
    multi.clear();
    page = p.target ? Math.floor((p.target - 1) / cap()) : 0;
    sharedSlot = 0;
    preview = false;
    history = [];
    future = [];
    dirty = false;
    _b17();
    fit();
}
function _bn() { return !dirty || confirm('Discard unsaved changes?'); }
function _bo(d, mode, copies) { _bm({ version: 1, paper: d, master: [], overrides: {}, data: [], skip: [], copies, start: 1, dx: 0, dy: 0, target: mode }, 'Untitled.catlabel'); dirty = true; }
function _bp(s, r) { return String(s ?? '').replace(/\{\{([^}]+)\}\}/g, (m, k) => Object.hasOwn(r, k) ? String(r[k]) : m); }
function _bq(v) {
    if (!v)
        v = '0';
    const nums = Array.from(v, c => c.charCodeAt(0) - 32);
    if (nums.some(n => n < 0 || n > 94))
        throw Error('Code 128: unsupported character');
    let sum = 104;
    nums.forEach((n, i) => sum += n * (i + 1));
    return [104, ...nums, sum % 103, 106].map(n => patterns[n]).join('');
}
function _br(html, r) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const allowed = new Set(['P', 'DIV', 'CENTER', 'SPAN', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'BR', 'SUB', 'SUP', 'FONT', 'H1', 'H2', 'H3', 'UL', 'OL', 'LI']);
    function clean(n) {
        if (n.nodeType === 3)
            return esc(_bp(n.textContent, r));
        if (n.nodeType !== 1)
            return '';
        const el = n;
        if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT'].includes(el.tagName))
            return '';
        const kids = Array.from(el.childNodes).map(clean).join('');
        if (!allowed.has(el.tagName))
            return kids;
        if (el.tagName === 'FONT') {
            if (el.getAttribute('face'))
                el.style.fontFamily = el.getAttribute('face');
            if (el.getAttribute('color'))
                el.style.color = el.getAttribute('color');
        }
        const align = el.tagName === 'CENTER' ? 'center' : el.getAttribute('align')?.toLowerCase();
        if (!el.style.textAlign && align && ['left', 'center', 'right', 'justify'].includes(align))
            el.style.textAlign = align;
        const s = Array.from(el.style).filter(k => ['font-family', 'font-size', 'font-weight', 'font-style', 'color', 'background-color', 'text-decoration', 'text-align', 'vertical-align', 'line-height', 'white-space', 'margin-top', 'margin-bottom', 'margin-left', 'margin-right'].includes(k)).map(k => `${k}:${el.style.getPropertyValue(k)}`).filter(x => !/url\(|expression|javascript/i.test(x)).join(';');
        const tag = el.tagName === 'CENTER' ? 'div' : el.tagName.toLowerCase();
        return `<${tag} style="${esc(s)}">${kids}</${tag}>`;
    }
    return Array.from(doc.body.childNodes).map(clean).join('');
}
function _bs(e, r, i, active) {
    let { x, y, w, h } = e;
    if (![x, y, w, h].every(Number.isFinite))
        return '';
    let v = _bp(e.value, r), c = esc(e.color || '#000000'), s = '', stroke = e.stroke_enabled === false ? 'none' : c, fill = e.fill_enabled ? esc(e.fill_color || '#fff') : 'none';
    if (e.kind === 'text') {
        if (e.rich_html) {
            s = `<foreignObject width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" style="font-family:${esc(e.font || 'sans-serif')};font-weight:${e.bold ? 'bold' : 'normal'};font-size:${Number(e.rich_base_size || e.size || 12)}pt;color:${c};width:max-content;transform-origin:top left;white-space:pre" data-rich="${w},${h}">${_br(e.rich_html, r)}</div></foreignObject>`;
        }
        else {
            s = `<foreignObject width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" style="font-family:${esc(e.font || 'sans-serif')};font-weight:${e.bold ? 'bold' : 'normal'};font-size:${Number(e.size || 12)}pt;color:${c};width:max-content;transform-origin:top left;white-space:pre" data-rich="${w},${h}">${esc(v)}</div></foreignObject>`;
        }
    }
    else if (e.kind === 'rect')
        s = `<rect width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${Number(e.stroke_width ?? .25)}"/>`;
    else if (e.kind === 'ellipse')
        s = `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="${Number(e.stroke_width ?? .25)}"/>`;
    else if (e.kind === 'line')
        s = `<path d="M0 0 L${w} ${h}" stroke="${stroke}" stroke-width="${Number(e.stroke_width ?? .25)}"/>`;
    else if (e.kind === 'image' && e.image)
        s = `<image href="${esc(imageUri(e))}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
    else if (e.kind === 'barcode') {
        try {
            const pattern = _bq(v), total = Array.from(pattern).reduce((a, ch) => a + ch.toLowerCase().charCodeAt(0) - 96, 20), unit = w / total, th = e.barcode_text ? Math.min(h, (e.barcode_font_pt ?? 8) * 25.4 / 72 * 1.25) : 0;
            let xx = 10 * unit;
            s = `<rect width="${w}" height="${h}" fill="white"/>`;
            for (const ch of pattern) {
                let ww = (ch.toLowerCase().charCodeAt(0) - 96) * unit;
                if (ch === ch.toUpperCase())
                    s += `<rect x="${xx}" width="${ww}" height="${h - th}" fill="black"/>`;
                xx += ww;
            }
            if (th)
                s += `<text x="${w / 2}" y="${h - th * .18}" text-anchor="middle" font-size="${th * .8}" fill="black">${esc(v || '0')}</text>`;
        }
        catch {
            s = '<text y="3" font-size="3" fill="red">Invalid Code 128</text>';
        }
    }
    else if (e.kind === 'qr') {
        try {
            s = _b2f(e, r, w, h);
        }
        catch {
            s = '<text y="3" font-size="3" fill="red">Invalid QR</text>';
        }
    }
    return `<g transform="translate(${x} ${y}) rotate(${Number(e.angle) || 0} ${w / 2} ${h / 2})" ${active ? `data-element="${i}"` : ''}>${s}${active ? `<rect width="${w}" height="${h}" fill="transparent" stroke="none"/>` : ''}</g>`;
}
function _bt(x, y, w, h) {
    const scale = Math.max(.01, zoom) * 3.779527559, u = 1 / scale;
    const major = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].find(n => n * scale >= 28) ?? 2000;
    const minor = major / ((major * scale >= 50) ? 5 : 2), bg = 'var(--ruler-bg)', fg = 'var(--ruler-ink)';
    let r = `<g data-ruler="active" pointer-events="none" font-family="system-ui,sans-serif" font-size="${9 * u}" fill="${fg}"><rect x="${x}" y="${y - 20 * u}" width="${w}" height="${19 * u}" fill="${bg}"/><rect x="${x - 28 * u}" y="${y}" width="${27 * u}" height="${h}" fill="${bg}"/><rect x="${x - 28 * u}" y="${y - 20 * u}" width="${27 * u}" height="${19 * u}" fill="${bg}"/><text x="${x - 24 * u}" y="${y - 6 * u}">mm</text>`;
    for (let i = 0; i * minor <= w + 1e-8; i++) {
        const v = i * minor, px = x + v, m = Math.abs(v / major - Math.round(v / major)) < 1e-7;
        r += `<path d="M${px} ${y - u}v${-(m ? 8 : 4) * u}" stroke="${fg}" stroke-width="${.7 * u}"/>`;
        if (m && v + 14 * u <= w)
            r += `<text x="${px + u}" y="${y - 10 * u}">${+v.toFixed(3)}</text>`;
    }
    for (let i = 0; i * minor <= h + 1e-8; i++) {
        const v = i * minor, py = y + v, m = Math.abs(v / major - Math.round(v / major)) < 1e-7;
        r += `<path d="M${x - u} ${py}h${-(m ? 8 : 4) * u}" stroke="${fg}" stroke-width="${.7 * u}"/>`;
        if (m && v + 10 * u <= h)
            r += `<text x="${x - 26 * u}" y="${py + 9 * u}">${+v.toFixed(3)}</text>`;
    }
    return r + '</g>';
}
function _bu(rects) {
    const edges = new Set();
    const r = (n) => Math.round(n * 1e6) / 1e6;
    for (const q of rects) {
        const x = r(q.x), y = r(q.y), a = r(q.x + q.w), b = r(q.y + q.h);
        for (const edge of [[x, y, a, y], [x, b, a, b], [x, y, x, b], [a, y, a, b]])
            edges.add(edge.join(','));
    }
    return [...edges];
}
function _bv(rects) { const g = Math.round(255 * (1 - cutDarkness / 100)); return `<g fill="none" stroke="rgb(${g},${g},${g})" stroke-width="${cutWidth}" stroke-dasharray="1.5 1" stroke-linecap="butt" pointer-events="none">${_bu(rects).map(e => { const [x, y, a, b] = e.split(','); return `<path d="M${x} ${y}L${a} ${b}"/>`; }).join('')}</g>`; }
function _bw(print, pg, output = false) {
    const d = p.paper, rs = _bc(), m = print ? _bg(output || !selectPrint) : null, single = !print && _bi(), vw = single ? d.w : d.pw, vh = single ? d.h : d.ph;
    let out = `<rect width="${vw}" height="${vh}" fill="white"/>`, overlay = '', activeRuler = '';
    const guides = [];
    for (let i = 0; i < (single ? 1 : cap()); i++) {
        const { x, y } = pos(i, print), idx = print ? m.get(pg * cap() + i) : single ? 0 : pg * cap() + i, active = !print && (single || p.target === idx + 1), id = `clip${++seq}`;
        if (!output)
            out += `<rect x="${x}" y="${y}" width="${d.w}" height="${d.h}" fill="${print && !selectPrint && packSelected && pg === 0 && (p.skip.includes(i) || i < p.start - 1) ? '#ddd' : 'white'}" stroke="${print && cutGuides ? 'none' : active ? '#2689db' : '#aaa'}" stroke-width="${active ? .35 : .16}" data-label="${i}"/>`;
        if (active)
            activeRuler = _bt(x, y, d.w, d.h);
        if (idx === undefined)
            continue;
        if (print && !output && selectPrint && printSelection.has(idx))
            overlay += `<rect x="${x}" y="${y}" width="${d.w}" height="${d.h}" fill="none" stroke="#1684e8" stroke-width=".7" pointer-events="none"/>`;
        if (print && cutGuides && (!selectPrint || output))
            guides.push({ x, y, w: d.w, h: d.h });
        const es = single ? p.master : _bd(idx);
        const moving = !print && drag?.type === 'move' && (single || drag.target === idx + 1) && drag.moved;
        out += `<defs><clipPath id="${id}"><rect width="${d.w}" height="${d.h}"/></clipPath></defs><g transform="translate(${x} ${y})" clip-path="url(#${id})" ${output ? '' : `data-label="${i}"`}>${es.map((e, j) => moving && j === drag.index ? '' : _bs(e, rs[idx] || {}, j, !print)).join('')}</g>`;
        if (active && !moving && multi.size > 1) {
            for (const i of multi) {
                const e = es[i];
                if (e)
                    overlay += `<g transform="translate(${x + e.x} ${y + e.y}) rotate(${Number(e.angle) || 0} ${e.w / 2} ${e.h / 2})"><rect width="${e.w}" height="${e.h}" fill="none" stroke="#1684e8" stroke-width=".3" stroke-dasharray="1 1" pointer-events="none"/></g>`;
            }
        }
        if (active && !moving && selected >= 0 && es[selected]) {
            const e = es[selected], h = 1.4 / Math.max(.5, zoom);
            overlay += `<g transform="translate(${x + e.x} ${y + e.y}) rotate(${Number(e.angle) || 0} ${e.w / 2} ${e.h / 2})"><rect width="${e.w}" height="${e.h}" fill="none" stroke="#1684e8" stroke-width=".25" pointer-events="none"/>`;
            for (const [a, b] of [[0, 0], [.5, 0], [1, 0], [0, .5], [1, .5], [0, 1], [.5, 1], [1, 1]])
                overlay += `<rect x="${a * e.w - h / 2}" y="${b * e.h - h / 2}" width="${h}" height="${h}" fill="white" stroke="#1684e8" stroke-width=".2" data-handle="${a},${b}"/>`;
            overlay += '</g>';
        }
    }
    if (!print && drag?.type === 'move' && drag.moved) {
        const a = pos(drag.i), e = { ...drag.old, x: a.x + drag.old.x + drag.dx, y: a.y + drag.old.y + drag.dy };
        overlay += `<g pointer-events="none" opacity=".85">${_bs(e, rs[drag.target - 1] || {}, drag.index, false)}</g>`;
        const dest = hit({ x: drag.a.x + drag.dx, y: drag.a.y + drag.dy });
        if (dest >= 0) {
            const b = pos(dest);
            overlay += `<rect x="${b.x}" y="${b.y}" width="${d.w}" height="${d.h}" fill="none" stroke="#1684e8" stroke-width=".4" pointer-events="none"/>`;
        }
    }
    return out + (print && cutGuides ? _bv(guides) : '') + activeRuler + overlay;
}
function _bx(root) {
    root.querySelectorAll('[data-rich]').forEach(el => {
        const [w, h] = el.dataset.rich.split(',').map(Number);
        el.style.transform = '';
        const a = el.scrollWidth, b = el.scrollHeight;
        if (a && b)
            el.style.transform = `scale(${w / a},${h / b})`;
    });
}
function _by() {
    if (!p)
        return;
    const s = $('sheet'), d = p.paper, v = _bj();
    s.setAttribute('viewBox', `0 0 ${v.w} ${v.h}`);
    s.style.width = `${v.w * 3.779527559 * zoom}px`;
    s.style.height = `${v.h * 3.779527559 * zoom}px`;
    s.innerHTML = _bw(preview, page);
    _bx(s);
    $('zoom').value = String(Math.round(zoom * 100));
    $('status').textContent = `${name}${dirty ? ' *' : ''} | ${d.pw} × ${d.ph} mm | ${cap()} labels / sheet | Page ${page + 1} | ${_bc().length} labels`;
    s.style.cursor = tool === 'zoom' ? 'zoom-in' : tool === 'hand' ? 'grab' : tool === 'select' ? 'default' : 'crosshair';
}
function fit() {
    if (!p)
        return;
    const w = $('workspace'), v = _bj();
    zoom = Math.max(.01, Math.min(64, (w.clientWidth - 76) / (v.w * 3.7795), (w.clientHeight - 76) / (v.h * 3.7795)));
    _by();
}
function _b10() {
    if (!p)
        return;
    if (_bi()) {
        fit();
        return;
    }
    const ws = $('workspace'), d = p.paper, i = _b1i(), a = pos(i, preview);
    zoom = Math.max(.01, Math.min(64, (ws.clientWidth - 76) / (d.w * 3.7795), (ws.clientHeight - 76) / (d.h * 3.7795)));
    _by();
    ws.scrollLeft = Math.max(0, (a.x + d.w / 2) * 3.7795 * zoom - ws.clientWidth / 2 + 38);
    ws.scrollTop = Math.max(0, (a.y + d.h / 2) * 3.7795 * zoom - ws.clientHeight / 2 + 38);
}
function _b11(label, key, v, kind = 'number') { return `<label class="field">${esc(label)}<input data-key="${key}" type="${kind}" ${kind === 'number' ? 'step="any"' : ''} value="${esc(v)}"></label>`; }
let openSections = ['Properties'];
function _b12() {
    const s = $('side');
    const old = Array.from(s.querySelectorAll('details'));
    if (old.length)
        openSections = old.filter(x => x.open).map(x => x.querySelector('summary')?.textContent || '');
    if (preview) {
        const plan = _b7(), err = _ba();
        s.innerHTML = `<h3>Print settings</h3><section class="print-section"><h4>1. Pages</h4><label>Source pages <select id="printscope">${['All pages', 'Single page', 'Page range'].map((v, i) => `<option value="${i}" ${i === printScope ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="field">Source page<input id="sourcepage" type="number" min="1" max="${_b3()}" value="${sourcePage + 1}"></label><p>of ${_b3()} source pages</p><input id="printrange" placeholder="1,3,5-12" value="${esc(printRange)}" ${printScope === 2 ? '' : 'hidden'}></section><section class="print-section"><h4>2. Labels</h4>${!p.data.length ? _b11('Label count', 'copies', p.copies) : ''}<label>Labels <select id="labelscope"><option value="0" ${!selectedOnly ? 'selected' : ''}>All labels on chosen pages</option><option value="1" ${selectedOnly ? 'selected' : ''}>Selected labels only</option></select></label><button class="wide" id="editselection" ${selectedOnly ? '' : 'disabled'}>${selectPrint ? 'Done selecting / Show print preview' : 'Choose labels on source preview'}</button><button class="wide" id="clearselection">Clear selected labels (${printSelection.size})</button>${selectPrint ? '<p>Click or drag to select; Shift removes selection.</p>' : ''}</section><section class="print-section"><h4>3. Placement</h4><label>Placement <select id="placement"><option value="0" ${!packSelected ? 'selected' : ''}>Keep original positions</option><option value="1" ${packSelected ? 'selected' : ''}>Arrange from start position</option></select></label>${packSelected ? _b11('Start position', 'start', p.start) : ''}${packSelected ? '<p>In print preview, click unused paper positions to skip or restore them.</p><button class="wide" id="clear">Clear skipped positions</button>' : ''}</section><section class="print-section"><h4>4. Print options</h4><label class="field">Copies<input id="outputcopies" type="number" min="1" max="500" value="${outputCopies}"></label><label><input type="checkbox" id="onesheet" ${oneSheet ? 'checked' : ''}> One sheet only</label><label><input type="checkbox" id="cutguides" ${cutGuides ? 'checked' : ''}> Print cutting guides</label><label class="field">Line darkness (%)<input id="cutdarkness" type="number" min="10" max="100" step="5" value="${cutDarkness}" ${cutGuides ? '' : 'disabled'}></label><label class="field">Line thickness (mm)<input id="cutwidth" type="number" min="0.1" max="0.5" step="0.05" value="${cutWidth}" ${cutGuides ? '' : 'disabled'}></label>${_b11('X correction (mm)', 'dx', p.dx)}${_b11('Y correction (mm)', 'dy', p.dy)}</section><section class="print-section"><h4>5. ${selectPrint ? 'Source preview' : 'Print preview'}</h4><div class="labelnav previewnav"><button id="firstpage">«</button><button id="prevpage">‹</button><input type="number" min="1" max="${_bh()}" data-key="page" value="${page + 1}"><span>/ ${_bh()}</span><button id="nextpage">›</button><button id="lastpage">»</button></div><p>${plan.count} labels per copy · ${plan.n} pages per copy</p><p><strong>Total sheets: ${plan.total}</strong></p>${err ? `<p class="print-warning">${esc(err)}</p>` : ''}<button class="wide" id="print" ${err ? 'disabled' : ''}>Print ${plan.total} sheet(s) / Save PDF</button></section>`;
        const refreshPrint = () => { selectPrint = false; page = 0; _b17(); };
        $('printscope').onchange = () => { printScope = +$('printscope').value; refreshPrint(); };
        $('sourcepage').onchange = () => {
            sourcePage = Math.max(0, Math.min(_b3() - 1, Math.floor(+$('sourcepage').value || 1) - 1));
            if (selectPrint) {
                page = sourcePage;
                _b17();
            }
            else
                refreshPrint();
        };
        $('printrange').onchange = () => { printRange = $('printrange').value; refreshPrint(); };
        $('labelscope').onchange = () => { selectedOnly = $('labelscope').value === '1'; selectPrint = selectedOnly; page = selectPrint ? sourcePage : 0; _b17(); };
        $('editselection').onclick = () => { selectPrint = !selectPrint; page = selectPrint ? sourcePage : 0; _b17(); };
        $('clearselection').onclick = () => { printSelection.clear(); _b17(); };
        $('placement').onchange = () => { packSelected = $('placement').value === '1'; refreshPrint(); };
        $('outputcopies').onchange = () => { outputCopies = Math.max(1, Math.min(500, Math.floor(+$('outputcopies').value || 1))); refreshPrint(); };
        $('onesheet').onchange = () => { oneSheet = $('onesheet').checked; refreshPrint(); };
        $('cutguides').onchange = () => { cutGuides = $('cutguides').checked; refreshPrint(); };
        $('cutdarkness').onchange = () => { cutDarkness = Math.max(10, Math.min(100, Number($('cutdarkness').value) || 35)); refreshPrint(); };
        $('cutwidth').onchange = () => { cutWidth = Math.max(.1, Math.min(.5, Number($('cutwidth').value) || .15)); refreshPrint(); };
        if ($('clear'))
            $('clear').onclick = () => { _b0(); p.skip = []; refreshPrint(); };
        $('print').onclick = _b28;
        const go = (n) => {
            page = Math.max(0, Math.min(_bh() - 1, n));
            if (selectPrint && printScope === 1)
                sourcePage = page;
            _b17();
        };
        $('firstpage').onclick = () => go(0);
        $('prevpage').onclick = () => go(page - 1);
        $('nextpage').onclick = () => go(page + 1);
        $('lastpage').onclick = () => go(_bh() - 1);
    }
    else {
        const e = _be()[selected];
        s.innerHTML = `<label><input type="checkbox" id="shared" ${p.target === 0 ? 'checked' : ''}> Shared design</label>${p.target ? `<div class="labelnav"><span>Active label</span><button id="prevlabel">‹</button><input type="number" data-key="target" value="${p.target}"><button id="nextlabel">›</button></div>` : ''}<details open><summary>Properties</summary>${e ? ['x', 'y', 'w', 'h', 'angle'].map((k, i) => _b11(['X (mm)', 'Y (mm)', 'Width (mm)', 'Height (mm)', 'Rotation'][i], `e.${k}`, e[k] ?? 0)).join('') + (_b1c(e) ? `<label><input type="checkbox" id="imageLock" ${e[_b1d(e)] ? 'checked' : ''}> Keep proportions</label>${['image', 'rect', 'ellipse'].includes(e.kind) ? `<button class="wide" id="imageReset">${e.kind === 'rect' ? 'Make square' : e.kind === 'ellipse' ? 'Make circle' : 'Reset proportions'}</button>` : ''}` : '') + '<button class="wide" id="edit">Edit object...</button>' : 'Select an object'}</details><details><summary>Paper</summary>${Object.entries(paperFields).map(([k, l]) => _b11(l, 'paper.' + k, p.paper[k])).join('')}<button class="wide" id="paperpreview">Layout preview / edit...</button><button class="wide" id="savetemplate">Save as template</button></details><details><summary>Data</summary><p>${p.data.length} records · ${_b24().length} columns</p>${p.data.length ? _b25(p.data.slice(0, 5), _b24()) + '<p>Showing first 5 records.</p>' : '<p>No imported data.</p>'}<button class="wide" id="import">Import CSV / TXT / XLSX / ODS</button><button class="wide" id="numbers">Numbering</button><button class="wide" id="data">View / edit data</button></details><details><summary>Objects</summary><button class="wide" id="selectallobjects">Select All</button><button class="wide" id="deselectobjects">Deselect All</button><button class="wide" id="deleteobjects">Delete Selected (${_b1m().length})</button>${_be().map((e, i) => `<button class="wide ${_b1m().includes(i) ? 'active' : ''}" data-object="${i}">${esc(e.kind)} ${i + 1}</button>`).join('')}</details>`;
        $('selectallobjects').onclick = _b1o;
        $('deselectobjects').onclick = () => _b1n([]);
        $('deleteobjects').onclick = _b1p;
        $('shared').onchange = () => {
            const shared = $('shared').checked;
            _b0();
            if (shared && p.target)
                lastIndividual = p.target;
            p.target = shared ? 0 : Math.min(Math.max(cap(), _bc().length), lastIndividual);
            page = p.target ? Math.floor((p.target - 1) / cap()) : 0;
            selected = -1;
            multi.clear();
            _b17();
            fit();
        };
        if (p.target) {
            const go = (n) => { p.target = Math.max(1, Math.min(Math.max(cap(), _bc().length), n)); page = Math.floor((p.target - 1) / cap()); selected = -1; multi.clear(); _b17(); };
            $('prevlabel').onclick = () => go(p.target - 1);
            $('nextlabel').onclick = () => go(p.target + 1);
        }
        if (e)
            $('edit').onclick = edit;
        if (e && _b1c(e)) {
            $('imageLock').onchange = () => { _b0(); _bf()[selected][_b1d(e)] = $('imageLock').checked; _b17(); };
            if ($('imageReset'))
                $('imageReset').onclick = async () => {
                    const project = p, index = selected, target = p.target;
                    try {
                        const ratio = e.kind === 'image' ? await _b1f(e) : 1;
                        if (p !== project || selected !== index || p.target !== target || _be()[index] !== e)
                            return;
                        _b0();
                        const o = _bf()[index];
                        o.h = o.w / ratio;
                        _b1g(o);
                        _b17();
                    }
                    catch (err) {
                        alert(err.message);
                    }
                };
        }
        $('paperpreview').onclick = () => {
            _b1u('Paper layout', `<div class="layout-columns"><section>${Object.entries(paperFields).map(([k, l]) => _b11(l, k, p.paper[k])).join('')}</section><section id="livepaper"></section></div>`, () => {
                const d = read();
                if (_bl(d)) {
                    _b0();
                    p.paper = d;
                    $('dialog').close();
                    _b17();
                    fit();
                }
            });
            const read = () => Object.fromEntries(Array.from($('dialog').querySelectorAll('[data-key]'), (e) => [e.dataset.key, +e.value]));
            const refresh = () => { $('livepaper').innerHTML = _b1x(read()); $('ok').disabled = !_bl(read()); };
            $('dialog').querySelectorAll('input').forEach((e) => e.oninput = refresh);
            refresh();
        };
        $('savetemplate').onclick = () => {
            const n = prompt('Template name');
            if (n?.trim()) {
                const a = JSON.parse(localStorage.getItem('customTemplates') || '[]');
                a.push({ name: n.trim(), brand: 'Custom', paper: clone(p.paper) });
                localStorage.setItem('customTemplates', JSON.stringify(a));
            }
        };
        $('import').onclick = () => $('csv').click();
        $('numbers').onclick = _b20;
        $('data').onclick = _b26;
        s.querySelectorAll('[data-object]').forEach((b) => b.onclick = (ev) => { const i = +b.dataset.object, rows = _b1m(); _b1n(ev.shiftKey ? (rows.includes(i) ? rows.filter(j => j !== i) : [...rows, i]) : [i]); });
    }
    if (!preview)
        s.querySelectorAll('details').forEach((d) => d.open = openSections.includes(d.querySelector('summary').textContent));
    s.querySelectorAll('input[data-key]').forEach((el) => el.onchange = () => {
        const k = el.dataset.key, v = +el.value;
        if (!Number.isFinite(v)) {
            _b17();
            return;
        }
        if (k === 'page') {
            page = Math.max(0, Math.min(_bh() - 1, Math.floor(v) - 1));
            if (selectPrint && printScope === 1)
                sourcePage = page;
            _b17();
            return;
        }
        if (k === 'target') {
            p.target = Math.max(1, Math.min(Math.max(cap(), _bc().length), Math.floor(v)));
            page = Math.floor((p.target - 1) / cap());
            selected = -1;
            multi.clear();
            _b17();
            return;
        }
        _b0();
        if (k.startsWith('paper.')) {
            const d = { ...p.paper, [k.slice(6)]: v };
            if (_bl(d))
                p.paper = d;
            else
                alert('Labels must fit the paper.');
        }
        else if (k.startsWith('e.')) {
            const e = _bf()[selected], key = k.slice(2);
            const old = clone(e);
            e[key] = ['w', 'h'].includes(key) ? Math.max(.1, v) : v;
            if (e.kind === 'text' && ['w', 'h'].includes(key))
                _b1b(e, old, e.w, e.h, key === 'h', e.keep_proportions === false);
            if (_b1c(e) && e[_b1d(e)] && ['w', 'h'].includes(key)) {
                Object.assign(e, _b1e(old, e.w, e.h, key === 'h'));
                _b1g(e);
            }
            else
                _b1h(e);
        }
        else
            p[k] = k === 'copies' ? Math.max(1, Math.min(100000, Math.floor(v))) : k === 'start' ? Math.max(1, Math.min(cap(), Math.floor(v))) : v;
        if (preview && k === 'start') {
            selectPrint = false;
            page = 0;
        }
        _b17();
    });
}
function _b13() { return Math.max(1, Math.ceil(_bc().length / cap())); }
function _b14(n) {
    if (!p.target)
        return;
    p.target = Math.min(Math.max(1, _bc().length), Math.max(1, (Math.min(_b13(), Math.max(1, n)) - 1) * cap() + 1));
    selected = -1;
    multi.clear();
    _b17();
}
function _b15(action) {
    if (p.data.length)
        return;
    const c = cap(), count = p.copies, pages = _b13(), pg = Math.floor((Math.max(1, p.target) - 1) / c);
    if (action === 'delete' && (!p.target || pages <= 1 || !confirm('Delete this page and its labels?')))
        return;
    if (action !== 'delete' && pages * c + c > 100000)
        return;
    _b0();
    if (action === 'delete') {
        const first = pg * c, end = Math.min(count, first + c), removed = end - first;
        const next = {};
        for (const [k, v] of Object.entries(p.overrides)) {
            const i = Number(k);
            if (i < first || i >= end)
                next[String(i >= end ? i - removed : i)] = v;
        }
        p.overrides = next;
        p.copies = count - removed;
        p.target = Math.min(pg, pages - 2) * c + 1;
    }
    else {
        const first = pages * c, content = Array.from({ length: c }, (_, i) => action === 'duplicate' && pg * c + i < count ? clone(_bd(pg * c + i)) : []);
        for (let i = count; i < first; i++)
            p.overrides[String(i)] = [];
        content.forEach((v, i) => p.overrides[String(first + i)] = v);
        p.copies = first + c;
        p.target = first + 1;
    }
    printSelection.clear();
    selected = -1;
    multi.clear();
    _b17();
    fit();
}
function _b16() {
    const bar = $('designpages');
    bar.hidden = preview;
    if (preview)
        return;
    const n = p.target ? Math.floor((p.target - 1) / cap()) + 1 : 1, total = _b13();
    bar.innerHTML = `<span>Design page</span><button id="dprev" ${!p.target || n <= 1 ? 'disabled' : ''}>‹</button><input id="dpage" type="number" min="1" max="${total}" value="${n}" ${!p.target ? 'disabled' : ''}><span>/ ${total}</span><button id="dnext" ${!p.target || n >= total ? 'disabled' : ''}>›</button><button id="dadd" ${p.data.length ? 'disabled' : ''}>Add page</button><button id="ddup" ${p.data.length || !p.target ? 'disabled' : ''}>Duplicate page</button><button id="ddel" ${p.data.length || !p.target || total <= 1 ? 'disabled' : ''}>Delete page</button>`;
    $('dprev').onclick = () => _b14(n - 1);
    $('dnext').onclick = () => _b14(n + 1);
    $('dpage').onchange = () => _b14(Math.floor(+$('dpage').value) || 1);
    $('dadd').onclick = () => _b15('add');
    $('ddup').onclick = () => _b15('duplicate');
    $('ddel').onclick = () => _b15('delete');
}
function _b17() {
    if (!p)
        return;
    if (preview)
        page = Math.max(0, Math.min(_bh() - 1, page));
    else {
        if (p.target)
            p.target = Math.min(p.target, Math.max(1, _bc().length));
        page = p.target ? Math.floor((p.target - 1) / cap()) : 0;
    }
    $('welcome').hidden = true;
    $('editor').hidden = false;
    document.title = name + ' — CatLabel Studio Web';
    $('design').classList.toggle('active', !preview);
    $('preview').classList.toggle('active', preview);
    _b18();
    _b12();
    _b16();
    _by();
}
function _b18() {
    $('tools').innerHTML = Object.entries(tools).map(([k, [i, t]]) => `<button title="${t}" aria-label="${t}" data-tool="${k}" class="${tool === k ? 'active' : ''}" ${preview && !['select', 'zoom', 'hand'].includes(k) ? 'disabled' : ''}>${i}</button>`).join('');
    $('tools').querySelectorAll('button').forEach((b) => b.onclick = () => {
        if (b.dataset.tool === 'delete')
            _b1p();
        else {
            tool = b.dataset.tool;
            _b18();
            _by();
        }
    });
}
function _b19(e) {
    const el = document.createElement('div');
    el.style.cssText = `position:absolute;left:-100000px;top:0;width:max-content;white-space:pre;font-family:${e.font || 'sans-serif'};font-size:${e.rich_html ? (e.rich_base_size || 12) : (e.size || 12)}pt;font-weight:${e.bold ? 'bold' : 'normal'};line-height:normal;color:black`;
    if (e.rich_html)
        el.innerHTML = _br(e.rich_html, {});
    else
        el.textContent = e.value || ' ';
    document.body.append(el);
    const scale = 25.4 / 96 * (e.rich_html ? (e.size || 12) / (e.rich_base_size || 12) : 1), r = el.getBoundingClientRect();
    el.remove();
    return { w: Math.max(.1, r.width * scale), h: Math.max(.1, r.height * scale) };
}
function _b1a(e) { const n = _b19(e); e.w = Math.max(.1, n.w * (e.text_stretch ?? 1)); e.h = Math.max(.1, n.h * (e.text_stretch_y ?? 1)); }
function _b1b(e, o, w, h, byHeight, free) {
    const n = _b19(o);
    if (free) {
        e.size = o.size;
        e.text_stretch = Math.max(.001, w / n.w);
        e.text_stretch_y = Math.max(.001, h / n.h);
    }
    else {
        e.size = Math.min(2000, Math.max(.1, (o.size || 12) * (byHeight ? h / n.h : w / n.w)));
        e.text_stretch = e.text_stretch_y = 1;
    }
    _b1a(e);
}
function _b1c(e) { return ['image', 'rect', 'ellipse', 'barcode', 'line'].includes(e.kind); }
function _b1d(e) { return e.kind === 'image' ? 'image_keep_proportions' : 'shape_keep_proportions'; }
function _b1e(o, w, h, byHeight) { const ratio = o.w / Math.max(.0001, o.h); return byHeight ? { w: h * ratio, h } : { w, h: w / ratio }; }
function _b1f(e) { return new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img.naturalWidth / img.naturalHeight); img.onerror = () => reject(new Error('Cannot read image dimensions')); img.src = imageUri(e); }); }
function _b1g(e) { const d = p.paper, f = Math.min(1, d.w / e.w, d.h / e.h); e.w *= f; e.h *= f; e.x = Math.max(0, Math.min(d.w - e.w, e.x)); e.y = Math.max(0, Math.min(d.h - e.h, e.y)); }
function _b1h(e) { const d = p.paper; e.w = Math.min(d.w, Math.max(.1, e.w)); e.h = Math.min(d.h, Math.max(.1, e.h)); e.x = Math.max(0, Math.min(d.w - e.w, e.x)); e.y = Math.max(0, Math.min(d.h - e.h, e.y)); }
function _b1i() { return p.target ? (p.target - 1) % cap() : 0; }
function xy(ev) { const s = $('sheet'), pt = s.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; return pt.matrixTransform(s.getScreenCTM().inverse()); }
function hit(pt) {
    const d = p.paper;
    for (let i = 0; i < (_bi() ? 1 : cap()); i++) {
        const a = pos(i, preview);
        if (pt.x >= a.x && pt.y >= a.y && pt.x <= a.x + d.w && pt.y <= a.y + d.h)
            return i;
    }
    return -1;
}
function add(k, x, y, w, h, symbolData) {
    if (k === 'symbol') {
        _b1u('Shapes & Symbols', `<label>Symbol <select id="symbolName">${Object.keys(SYMBOLS).map(n => `<option>${esc(n)}</option>`).join('')}</select></label><label>Color <input id="symbolColor" type="color" value="#000000"></label><div id="symbolPreview"></div>`, () => { const b = symbolSvg($('symbolName').value, $('symbolColor').value); $('dialog').close(); add('image', x, y, w, h, b); });
        const update = () => { $('symbolPreview').innerHTML = `<img width="80" height="80" src="${imageUri({ image: symbolSvg($('symbolName').value, $('symbolColor').value) })}">`; };
        $('symbolName').onchange = $('symbolColor').oninput = update;
        update();
        return;
    }
    _b0();
    const e = { kind: k, x, y, w: Math.max(.1, w), h: Math.max(.1, h), angle: 0, size: 12, value: k === 'text' ? 'Text' : '123456', font: 'Sans Serif', color: '#000000', bold: false, stroke_enabled: true, stroke_width: .25, fill_enabled: ['rect', 'ellipse'].includes(k), fill_color: '#ffffff', barcode_text: k === 'barcode', barcode_font_pt: 8 };
    if (k === 'qr')
        Object.assign(e, { value: '', qr_type: 'text', qr_fields: { text: '' }, qr_ecc: 'M' });
    if (k === 'image') {
        e.image_keep_proportions = true;
        if (symbolData) {
            e.image = symbolData;
            e.w = e.h = Math.min(e.w, e.h);
        }
    }
    if (k === 'text') {
        e.text_stretch = 1;
        e.text_stretch_y = 1;
        e.keep_proportions = true;
        _b1a(e);
    }
    _b1h(e);
    _bf().push(e);
    multi.clear();
    selected = _be().length - 1;
    tool = 'select';
    _b17();
    if (k === 'image' && !symbolData)
        $('image').click();
    else if (k === 'qr')
        _b2g(e, true);
    else if (k === 'text' || k === 'barcode')
        edit();
}
function _b1m() { return multi.size ? [...multi].filter(i => !!_be()[i]).sort((a, b) => a - b) : selected >= 0 && _be()[selected] ? [selected] : []; }
function _b1n(rows) { multi = new Set(rows.length > 1 ? rows : []); selected = rows.length === 1 ? rows[0] : -1; _b17(); }
function _b1o() {
    if (p && !preview)
        _b1n(_be().map((_, i) => i));
}
function _b1p() {
    if (!p || preview)
        return;
    const rows = _b1m();
    if (!rows.length)
        return;
    _b0();
    const es = _bf();
    for (const i of rows.reverse())
        es.splice(i, 1);
    _b1n([]);
}
function copy() {
    if (p && !preview && _b1m().length)
        clip = clone(_b1m().map(i => _be()[i]));
}
function _b1r(whole = false) {
    if (!p || preview || (!whole && selected < 0))
        return;
    const n = Number(prompt('Destination label number', String(p.target + 1)));
    if (!Number.isInteger(n) || n < 1 || n > Math.max(cap(), _bc().length) || n === p.target)
        return;
    if (whole && !confirm('Replace the destination label design?'))
        return;
    const value = clone(whole ? _be() : _be()[selected]);
    _b0();
    p.target = n;
    page = Math.floor((n - 1) / cap());
    if (whole) {
        p.overrides[String(n - 1)] = value;
        selected = -1;
        multi.clear();
    }
    else {
        _bf().push(value);
        selected = _be().length - 1;
    }
    _b17();
}
function _b1s() {
    if (!p?.target || preview)
        return;
    _b0();
    delete p.overrides[String(p.target - 1)];
    selected = -1;
    multi.clear();
    _b17();
}
function _b1t() {
    if (!p || preview || !clip)
        return;
    _b0();
    const es = _bf(), start = es.length;
    for (const e of clone(Array.isArray(clip) ? clip : [clip])) {
        e.x += 1;
        e.y += 1;
        _b1h(e);
        es.push(e);
    }
    _b1n(es.slice(start).map((_, i) => start + i));
}
let spacePan = false;
window.addEventListener('keydown', e => {
    if (e.code === 'Space' && p && !$('dialog').open && !['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(e.target.tagName) && !e.target.isContentEditable) {
        e.preventDefault();
        spacePan = true;
        sheet.style.cursor = 'grab';
    }
});
window.addEventListener('keyup', e => {
    if (e.code === 'Space') {
        spacePan = false;
        if (p)
            _by();
    }
});
window.addEventListener('blur', () => spacePan = false);
const sheet = $('sheet');
sheet.addEventListener('pointerdown', (ev) => {
    if (!p || ![0, 1].includes(ev.button))
        return;
    const a = xy(ev), i = hit(a);
    if (tool === 'hand' || spacePan || ev.button === 1) {
        drag = { type: 'pan', x: ev.clientX, y: ev.clientY, l: $('workspace').scrollLeft, t: $('workspace').scrollTop };
        sheet.setPointerCapture(ev.pointerId);
        return;
    }
    if (tool === 'zoom') {
        drag = { type: 'zoom', a, alt: ev.altKey };
        sheet.setPointerCapture(ev.pointerId);
        return;
    }
    if (preview) {
        if (!selectPrint && (!packSelected || page !== 0))
            return;
        drag = { type: selectPrint ? 'printselect' : 'skip', a, shift: ev.shiftKey };
        sheet.setPointerCapture(ev.pointerId);
        return;
    }
    const handle = ev.target.closest('[data-handle]');
    if (handle && _be()[selected]) {
        _b0();
        drag = { type: 'resize', a, old: clone(_be()[selected]), handle: handle.dataset.handle.split(',').map(Number) };
        sheet.setPointerCapture(ev.pointerId);
        return;
    }
    if (i < 0) {
        selected = -1;
        multi.clear();
        _b17();
        return;
    }
    if (p.target && p.target !== page * cap() + i + 1) {
        p.target = page * cap() + i + 1;
        lastIndividual = p.target;
        selected = -1;
        multi.clear();
    }
    if (tool !== 'select') {
        if (!p.target)
            sharedSlot = i;
        drag = { type: 'create', a, i, k: tool, target: p.target };
        sheet.setPointerCapture(ev.pointerId);
        return;
    }
    const obj = ev.target.closest('[data-element]');
    if (!p.target)
        sharedSlot = i;
    if (obj && ev.shiftKey) {
        const j = +obj.dataset.element, rows = _b1m();
        _b1n(rows.includes(j) ? rows.filter(k => k !== j) : [...rows, j]);
        return;
    }
    if (!obj) {
        const rows = ev.shiftKey ? _b1m() : [];
        _b1n(rows);
        drag = { type: 'selectband', a, i, rows };
        sheet.setPointerCapture(ev.pointerId);
        return;
    }
    multi.clear();
    selected = +obj.dataset.element;
    if (selected >= 0) {
        drag = { type: 'move', a, old: clone(_be()[selected]), i, target: p.target, index: selected, cross: !!p.target, dx: 0, dy: 0, moved: false, clientX: ev.clientX, clientY: ev.clientY };
        sheet.setPointerCapture(ev.pointerId);
    }
    _b17();
});
sheet.addEventListener('pointermove', (ev) => {
    if (!drag)
        return;
    if (drag.type === 'pan') {
        $('workspace').scrollLeft = drag.l + drag.x - ev.clientX;
        $('workspace').scrollTop = drag.t + drag.y - ev.clientY;
        return;
    }
    const b = xy(ev), dx = b.x - drag.a.x, dy = b.y - drag.a.y;
    if (drag.type === 'move') {
        drag.dx = dx;
        drag.dy = dy;
        drag.moved = drag.moved || Math.hypot(ev.clientX - drag.clientX, ev.clientY - drag.clientY) > 3;
        _by();
    }
    else if (drag.type === 'resize') {
        const e = _bf()[selected], o = drag.old, [a, b] = drag.handle;
        Object.assign(e, o);
        if (a !== .5) {
            e.w = Math.max(.1, o.w + (a === 0 ? -dx : dx));
            if (a === 0)
                e.x = o.x + o.w - e.w;
        }
        if (b !== .5) {
            e.h = Math.max(.1, o.h + (b === 0 ? -dy : dy));
            if (b === 0)
                e.y = o.y + o.h - e.h;
        }
        if (e.kind === 'text') {
            _b1b(e, o, e.w, e.h, b !== .5, ev.shiftKey || e.keep_proportions === false);
            if (a === 0)
                e.x = o.x + o.w - e.w;
            if (b === 0)
                e.y = o.y + o.h - e.h;
        }
        if (_b1c(e) && (!!o[_b1d(o)] !== !!ev.shiftKey)) {
            Object.assign(e, _b1e(o, e.w, e.h, a === .5 || (b !== .5 && Math.abs(e.h / o.h - 1) > Math.abs(e.w / o.w - 1))));
            _b1g(e);
            e.x = a === 0 ? o.x + o.w - e.w : a === .5 ? o.x + (o.w - e.w) / 2 : o.x;
            e.y = b === 0 ? o.y + o.h - e.h : b === .5 ? o.y + (o.h - e.h) / 2 : o.y;
            _b1g(e);
        }
        else
            _b1h(e);
        _by();
    }
    else {
        _by();
        sheet.insertAdjacentHTML('beforeend', `<rect x="${Math.min(drag.a.x, b.x)}" y="${Math.min(drag.a.y, b.y)}" width="${Math.abs(dx)}" height="${Math.abs(dy)}" fill="#2485da22" stroke="#2485da" stroke-width=".3" pointer-events="none"/>`);
    }
});
sheet.addEventListener('pointerup', (ev) => {
    if (!drag)
        return;
    const d = drag;
    drag = null;
    const b = xy(ev), dx = b.x - d.a?.x, dy = b.y - d.a?.y;
    if (d.type === 'zoom') {
        if (d.alt)
            zoom /= 1.4;
        else if (Math.abs(dx) > 2 && Math.abs(dy) > 2) {
            zoom = Math.min(64, Math.min($('workspace').clientWidth / (Math.abs(dx) * 3.78), $('workspace').clientHeight / (Math.abs(dy) * 3.78)));
            _by();
            $('workspace').scrollLeft = (Math.min(d.a.x, b.x) * 3.78 * zoom);
            $('workspace').scrollTop = (Math.min(d.a.y, b.y) * 3.78 * zoom);
        }
        else
            zoom *= 1.4;
    }
    else if (d.type === 'printselect') {
        const m = _bg(), x = Math.min(d.a.x, b.x), y = Math.min(d.a.y, b.y), xx = Math.max(d.a.x, b.x), yy = Math.max(d.a.y, b.y), click = Math.abs(dx) + Math.abs(dy) < .5;
        for (let i = 0; i < cap(); i++) {
            const a = pos(i, true), idx = m.get(page * cap() + i);
            if (idx !== undefined && (click ? hit(b) === i : a.x < xx && a.x + p.paper.w > x && a.y < yy && a.y + p.paper.h > y)) {
                if (d.shift || (click && printSelection.has(idx)))
                    printSelection.delete(idx);
                else
                    printSelection.add(idx);
            }
        }
    }
    else if (d.type === 'skip' && page === 0) {
        _b0();
        const x = Math.min(d.a.x, b.x), y = Math.min(d.a.y, b.y), xx = Math.max(d.a.x, b.x), yy = Math.max(d.a.y, b.y), click = Math.abs(dx) + Math.abs(dy) < .5;
        for (let i = 0; i < cap(); i++) {
            const a = pos(i, true);
            if (click ? hit(b) === i : a.x < xx && a.x + p.paper.w > x && a.y < yy && a.y + p.paper.h > y) {
                if (d.shift || click && p.skip.includes(i))
                    p.skip = p.skip.filter((n) => n !== i);
                else if (!p.skip.includes(i))
                    p.skip.push(i);
            }
        }
    }
    else if (d.type === 'move') {
        if (d.moved) {
            const dest = hit(b), target = d.cross ? page * cap() + dest + 1 : 0;
            if (dest >= 0 && (!d.cross || !p.data.length || target <= _bc().length)) {
                _b0();
                const moved = clone(d.old), from = pos(d.i), to = pos(dest);
                moved.x = from.x + d.old.x + dx - to.x;
                moved.y = from.y + d.old.y + dy - to.y;
                _b1h(moved);
                if (d.cross && target !== d.target) {
                    _bf().splice(d.index, 1);
                    if (!p.data.length)
                        p.copies = Math.max(p.copies, target);
                    p.target = target;
                    lastIndividual = target;
                    _bf().push(moved);
                    selected = _be().length - 1;
                }
                else {
                    _bf()[d.index] = moved;
                    selected = d.index;
                }
            }
        }
    }
    else if (d.type === 'selectband') {
        const o = pos(d.i), x = Math.min(d.a.x, b.x) - o.x, y = Math.min(d.a.y, b.y) - o.y, xx = Math.max(d.a.x, b.x) - o.x, yy = Math.max(d.a.y, b.y) - o.y;
        const rows = Math.abs(dx) + Math.abs(dy) < .5 ? [] : _be().map((e, i) => e.x < xx && e.x + e.w > x && e.y < yy && e.y + e.h > y ? i : -1).filter((i) => i >= 0);
        _b1n([...new Set([...d.rows, ...rows])]);
        return;
    }
    else if (d.type === 'create') {
        p.target = d.target;
        const a = pos(d.i);
        add(d.k, Math.min(d.a.x, b.x) - a.x, Math.min(d.a.y, b.y) - a.y, Math.abs(dx) < .5 ? 15 : Math.abs(dx), Math.abs(dy) < .5 ? 5 : Math.abs(dy));
        return;
    }
    _b17();
});
sheet.addEventListener('pointercancel', () => {
    if (drag) {
        drag = null;
        _b17();
    }
});
sheet.addEventListener('dblclick', () => {
    if (!preview && selected >= 0)
        edit();
});
sheet.addEventListener('wheel', (e) => {
    if (e.ctrlKey) {
        e.preventDefault();
        const a = xy(e), ws = $('workspace');
        zoom = Math.max(.01, Math.min(64, zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
        _by();
        const pt = sheet.createSVGPoint();
        pt.x = a.x;
        pt.y = a.y;
        const b = pt.matrixTransform(sheet.getScreenCTM());
        ws.scrollLeft += b.x - e.clientX;
        ws.scrollTop += b.y - e.clientY;
    }
}, { passive: false });
function _b1u(title, body, ok) { const d = $('dialog'); d.classList.remove('layout-dialog', 'text-dialog', 'qr-dialog'); d.classList.toggle('text-dialog', title === 'Edit text'); d.innerHTML = `<h2>${esc(title)}</h2>${body}<div class="dialogfoot"><button id="cancel">Cancel</button><button id="ok">OK</button></div>`; $('cancel').onclick = () => d.close(); $('ok').onclick = ok; d.showModal(); }
function _b1v(e) { const o = clone(e); const val = (k) => Number($('dialog').querySelector(`[data-key="${k}"]`)?.value); o.value = $('rich').innerText; o.rich_html = `<html><body><div style="font-family:${esc(e.font || 'Sans Serif')};font-size:${Number(e.rich_base_size || e.size || 12)}pt;font-weight:${e.bold ? 'bold' : 'normal'};color:${esc(e.color || '#000000')};text-align:${esc($('rich').style.textAlign || 'start')}">${_br($('rich').innerHTML, {})}</div></body></html>`; o.rich_base_size = e.rich_base_size || e.size || 12; o.size = Number.isFinite(val('size')) && val('size') > 0 ? Math.min(2000, val('size')) : (e.size || 12); o.font = $('font').value || 'Sans Serif'; o.keep_proportions = $('keep').checked; o.text_stretch = o.keep_proportions ? 1 : Math.max(.001, val('sx') / 100); o.text_stretch_y = o.keep_proportions ? 1 : Math.max(.001, val('sy') / 100); _b1a(o); _b1h(o); return o; }
function edit() {
    if (!p || preview)
        return;
    const e = _be()[selected];
    if (!e)
        return;
    if (e.kind === 'qr') {
        _b2g(e);
        return;
    }
    let body = '';
    if (e.kind === 'text') {
        body = `<div>${['bold', 'italic', 'underline', 'strikeThrough'].map((k, i) => `<button data-format="${k}">${['B', 'I', 'U', 'S'][i]}</button>`).join('')} <input id="font" placeholder="Font family" value="${esc(e.font)}"><input id="fontcolor" type="color" value="${esc(e.color)}"></div><div class="rich-frame"><div class="rich" id="rich" contenteditable="true">${e.rich_html ? _br(e.rich_html, {}) : esc(e.value).replace(/\n/g, '<br>')}</div></div>${_b11('Font size (pt)', 'size', e.size)}<label><input id="keep" type="checkbox" ${e.keep_proportions !== false ? 'checked' : ''}> Keep proportions</label>${_b11('Horizontal scaling (%)', 'sx', 100 * (e.text_stretch ?? 1))}${_b11('Vertical scaling (%)', 'sy', 100 * (e.text_stretch_y ?? 1))}<button id="resetScale">Reset proportions</button><div class="rich-tools">${[['justifyLeft', 'Left'], ['justifyCenter', 'Center'], ['justifyRight', 'Right'], ['justifyFull', 'Justify'], ['superscript', 'x²'], ['subscript', 'x₂'], ['removeFormat', 'Clear formatting']].map(([k, l]) => `<button data-format="${k}">${l}</button>`).join('')}<label>Background <input type="color" id="bgcolor" value="#ffffff"></label><label>Selected size (pt) <input type="number" id="selectionSize" min=".1" max="2000" value="12"></label><label>Line spacing (%) <input id="spacing" type="number" min="50" max="400" value="100"></label></div>`;
    }
    else if (['barcode', 'qr'].includes(e.kind)) {
        body = `<textarea id="value" class="wide">${esc(e.value)}</textarea>` + (e.kind === 'barcode' ? `<label><input type="checkbox" id="bt" ${e.barcode_text ? 'checked' : ''}> Show text below barcode</label>${_b11('Font size (pt)', 'bp', e.barcode_font_pt ?? 8)}` : '');
    }
    else if (e.kind === 'image') {
        body = '<button id="replace">Replace image</button>';
    }
    else {
        body = `<label class="field">Stroke color<input type="color" id="stroke" value="${esc(e.color)}"></label>${_b11('Stroke width (mm)', 'sw', e.stroke_width ?? .25)}<label><input type="checkbox" id="se" ${e.stroke_enabled !== false ? 'checked' : ''}> Stroke enabled</label><label class="field">Fill color<input type="color" id="fill" value="${esc(e.fill_color || '#ffffff')}"></label><label><input type="checkbox" id="fe" ${e.fill_enabled ? 'checked' : ''}> Fill enabled</label>`;
    }
    if (['text', 'barcode', 'qr'].includes(e.kind))
        body += _b27();
    _b1u('Edit ' + e.kind, body, () => {
        _b0();
        const o = _bf()[selected];
        const val = (k) => +($('dialog').querySelector(`[data-key="${k}"]`)?.value || 0);
        if (e.kind === 'text') {
            Object.assign(o, _b1v(e));
        }
        else if (['barcode', 'qr'].includes(e.kind)) {
            o.value = $('value').value;
            if (e.kind === 'barcode') {
                o.barcode_text = $('bt').checked;
                o.barcode_font_pt = Math.max(.1, val('bp'));
            }
        }
        else if (e.kind !== 'image') {
            o.color = $('stroke').value;
            o.stroke_width = Math.max(0, val('sw'));
            o.stroke_enabled = $('se').checked;
            o.fill_color = $('fill').value;
            o.fill_enabled = $('fe').checked;
        }
        $('dialog').close();
        _b17();
    });
    if (e.kind === 'text') {
        $('dialog').querySelectorAll('[data-format]').forEach((b) => { b.onmousedown = (ev) => ev.preventDefault(); b.onclick = () => { restore(); document.execCommand('styleWithCSS', false, 'true'); document.execCommand(b.dataset.format); rememberRange(); live(); }; });
        const rich = $('rich');
        rich.style.fontFamily = e.font || 'sans-serif';
        rich.style.fontSize = (e.rich_base_size || e.size || 12) + 'pt';
        rich.style.fontWeight = e.bold ? 'bold' : 'normal';
        rich.style.color = e.color || '#000000';
        let range = null;
        const rememberRange = () => {
            const sel = getSelection();
            if (sel?.rangeCount && rich.contains(sel.anchorNode))
                range = sel.getRangeAt(0).cloneRange();
        };
        rich.addEventListener('keyup', rememberRange);
        rich.addEventListener('mouseup', rememberRange);
        const restore = () => {
            rich.focus();
            if (range) {
                const sel = getSelection();
                sel.removeAllRanges();
                sel.addRange(range);
            }
        };
        const command = (k, v) => { restore(); document.execCommand(k, false, v); rememberRange(); live(); };
        $('fontcolor').onchange = () => command('foreColor', $('fontcolor').value);
        $('bgcolor').onchange = () => command('hiliteColor', $('bgcolor').value);
        $('font').onchange = () => command('fontName', $('font').value);
        $('selectionSize').oninput = () => {
            const n = Number($('selectionSize').value);
            if (!range || range.collapsed || !Number.isFinite(n) || n <= 0)
                return;
            restore();
            document.execCommand('fontSize', false, '7');
            const fonts = Array.from(rich.querySelectorAll('font[size="7"]'));
            let first = null, last = null;
            fonts.forEach(f => {
                const span = document.createElement('span');
                span.style.fontSize = Math.min(2000, n) + 'pt';
                while (f.firstChild)
                    span.append(f.firstChild);
                f.replaceWith(span);
                first ??= span;
                last = span;
            });
            if (first && last) {
                range = document.createRange();
                range.setStartBefore(first);
                range.setEndAfter(last);
            }
            live();
        };
        $('spacing').onchange = () => {
            restore();
            const node = getSelection()?.anchorNode;
            const block = (node?.nodeType === 1 ? node : node?.parentElement);
            const para = block?.closest('p,div');
            if (para && rich.contains(para))
                para.style.lineHeight = +$('spacing').value + '%';
            live();
        };
        const sx = $('dialog').querySelector('[data-key="sx"]'), sy = $('dialog').querySelector('[data-key="sy"]');
        const lock = () => {
            sx.disabled = sy.disabled = $('keep').checked;
            if ($('keep').checked)
                sx.value = sy.value = 100;
        };
        const size = $('dialog').querySelector('[data-key="size"]');
        const live = () => {
            const draft = _b1v(e);
            rich.style.zoom = String(draft.size / (e.rich_base_size || e.size || 12));
            const list = _be(), index = selected, original = list[index];
            if (original !== e)
                return;
            list[index] = draft;
            try {
                _by();
            }
            finally {
                list[index] = original;
            }
        };
        size.oninput = live;
        sx.oninput = sy.oninput = live;
        rich.addEventListener('input', live);
        $('keep').onchange = () => { lock(); live(); };
        $('resetScale').onclick = () => { sx.value = sy.value = 100; live(); };
        $('dialog').addEventListener('close', () => {
            if (p)
                _by();
        }, { once: true });
        lock();
        live();
        if ($('insertfield')) {
            $('insertfield').onclick = () => { restore(); document.execCommand('insertText', false, '{{' + _b24()[+$('datafield').value] + '}}'); rememberRange(); live(); };
        }
    }
    if (['barcode', 'qr'].includes(e.kind) && $('insertfield')) {
        $('insertfield').onclick = () => { const el = $('value'); el.setRangeText('{{' + _b24()[+$('datafield').value] + '}}', el.selectionStart, el.selectionEnd, 'end'); el.focus(); };
    }
    if ($('datafield')) {
        const update = () => { $('fieldexample').textContent = 'Example: ' + String(p.data[0]?.[_b24()[+$('datafield').value]] ?? ''); };
        $('datafield').onchange = update;
        update();
    }
    if (e.kind === 'image')
        $('replace').onclick = () => { $('dialog').close(); $('image').click(); };
}
function _b1x(d) {
    const good = _bl(d), w = Math.max(1, Number(d.pw) || 1), h = Math.max(1, Number(d.ph) || 1), cols = Math.min(100, Math.max(0, Math.floor(d.cols) || 0)), rows = Math.min(100, Math.max(0, Math.floor(d.rows) || 0));
    let shapes = '';
    for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++)
            shapes += `<rect x="${d.left + x * (d.w + d.gx)}" y="${d.top + y * (d.h + d.gy)}" width="${Math.max(0, d.w)}" height="${Math.max(0, d.h)}" fill="${good ? '#dce9f5' : '#f4b6ae'}" stroke="#6485a5" stroke-width=".6"/>`;
    const r = d.pw - d.left - d.cols * d.w - (d.cols - 1) * d.gx, b = d.ph - d.top - d.rows * d.h - (d.rows - 1) * d.gy;
    return `<div class="paper-preview"><svg viewBox="0 0 ${w} ${h}" aria-label="Paper layout"><rect width="${w}" height="${h}" fill="white"/>${shapes}</svg></div><p>${cols * rows} labels per sheet<br>Right margin: ${r.toFixed(2)} mm<br>Bottom margin: ${b.toFixed(2)} mm</p><p class="${good ? 'valid' : 'invalid'}">${good ? 'Valid layout' : 'Labels do not fit the paper.'}</p>`;
}
function _b1y(d = DEFAULT) {
    if (!_bn())
        return;
    let paper = { ...d }, step = 0, mode = 0, count = d.cols * d.rows, auto = true;
    const names = ['1. Paper format', '2. Label layout', '3. Design mode'];
    const formats = [[210, 297], [297, 210], [148, 210], [215.9, 279.4], [50, 30]];
    let format = formats.findIndex(([w, h]) => w === paper.pw && h === paper.ph);
    if (format < 0)
        format = 5;
    _b1u('New label project', '<div id="wizardbody"></div>', () => { });
    const dlg = $('dialog');
    dlg.classList.add('layout-dialog');
    const update = () => {
        const v = $('wizardbody');
        v.querySelectorAll('[data-key]').forEach((el) => {
            if (el.dataset.key === 'count')
                count = +el.value;
            else
                paper[el.dataset.key] = +el.value;
        });
        if (auto)
            count = paper.cols * paper.rows;
        $('livepaper').innerHTML = _b1x(paper);
        $('ok').disabled = step === 0 ? !(paper.pw > 0 && paper.ph > 0 && paper.pw <= 2000 && paper.ph <= 2000) : !_bl(paper) || (step === 2 && (!Number.isInteger(count) || count < 1 || count > 100000));
    };
    const paint = () => {
        const fields = (keys) => keys.map(k => _b11(paperFields[k] + (['cols', 'rows'].includes(k) ? '' : ' (mm)'), k, paper[k])).join('');
        let left = step === 0 ? `<label class="field">Format<select id="format">${['A4 (210 x 297 mm)', 'A4 landscape', 'A5', 'Letter', 'Roll / single label', 'Custom format'].map((v, i) => `<option value="${i}" ${format === i ? 'selected' : ''}>${v}</option>`).join('')}</select></label>${fields(['pw', 'ph'])}` : step === 1 ? fields(['cols', 'rows', 'w', 'h', 'left', 'top', 'gx', 'gy']) : `<label class="field">Design mode<select id="mode">${['Same design on all labels', 'Individual designs', 'Data import / numbering'].map((v, i) => `<option value="${i}" ${mode === i ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="field">Quantity<select id="quantity"><option value="auto" ${auto ? 'selected' : ''}>Fill one sheet</option><option value="custom" ${!auto ? 'selected' : ''}>Custom count</option></select></label>${_b11('Label count', 'count', count)}`;
        $('wizardbody').innerHTML = `<h3>${names[step]}</h3><div class="layout-columns"><section>${left}</section><section id="livepaper"></section></div>`;
        $('wizardbody').querySelectorAll('input').forEach((e) => e.oninput = update);
        if (step === 0)
            $('format').onchange = () => {
                format = +$('format').value;
                if (format < 5) {
                    [paper.pw, paper.ph] = formats[format];
                    if (format === 4)
                        Object.assign(paper, { cols: 1, rows: 1, w: paper.pw, h: paper.ph, left: 0, top: 0, gx: 0, gy: 0 });
                    else if (format === 0)
                        paper = { ...DEFAULT };
                }
                paint();
            };
        if (step === 2) {
            $('mode').onchange = () => mode = +$('mode').value;
            $('quantity').onchange = () => {
                auto = $('quantity').value === 'auto';
                if (auto)
                    count = paper.cols * paper.rows;
                paint();
            };
            $('wizardbody').querySelector('[data-key=count]').disabled = auto;
        }
        $('back').disabled = step === 0;
        $('ok').textContent = step === 2 ? 'Create project' : 'Next';
        update();
    };
    const back = document.createElement('button');
    back.id = 'back';
    back.textContent = 'Back';
    $('cancel').after(back);
    back.onclick = () => { update(); step--; paint(); };
    $('ok').onclick = () => {
        update();
        if ($('ok').disabled)
            return;
        if (step < 2) {
            step++;
            paint();
        }
        else {
            dlg.close();
            _bo(paper, mode === 1 ? 1 : 0, count);
            if (mode === 2) {
                $('side').querySelectorAll('details')[2].open = true;
            }
        }
    };
    paint();
}
async function _b1z() {
    let a = await (await fetch('catalog.json')).json();
    for (const [cols, rows] of [[1, 1], [2, 4], [2, 6], [2, 8], [3, 7], [3, 8], [4, 10]])
        a.unshift({ name: `A4 - ${cols} x ${rows}`, brand: 'Generic', paper: { ...DEFAULT, cols, rows, left: 10, top: 10, gx: 0, gy: 0, w: Math.floor(190 / cols * 100) / 100, h: Math.floor(277 / rows * 100) / 100 } });
    a.push(...JSON.parse(localStorage.getItem('customTemplates') || '[]'));
    const fav = new Set(JSON.parse(localStorage.getItem('templateFavorites') || '[]'));
    const key = (t) => JSON.stringify([t.name, t.paper]);
    let chosen = null;
    _b1u('Label templates', `<input id="search" class="wide" placeholder="Search manufacturer, part, dimensions"><div class="filters"><select id="brand"><option value="">All manufacturers</option>${[...new Set(a.map((t) => t.brand || 'Custom'))].sort().map(b => `<option>${esc(b)}</option>`).join('')}</select><select id="formatfilter"><option value="">All paper formats</option>${[...new Set(a.map((t) => t.format || 'Custom'))].sort().map(b => `<option>${esc(b)}</option>`).join('')}</select><label><input id="onlyfav" type="checkbox"> Favorites only</label></div><div class="layout-columns"><div class="catalog" id="results"></div><section><div id="catalogpreview">Select a template</div><button id="favorite" disabled>Toggle favorite</button></section></div>`, () => {
        if (chosen) {
            $('dialog').close();
            _b1y(chosen.paper);
        }
    });
    const dlg = $('dialog');
    dlg.classList.add('layout-dialog');
    $('ok').textContent = 'Use template';
    $('ok').disabled = true;
    const list = () => {
        const q = $('search').value.toLowerCase();
        $('results').innerHTML = '';
        for (const t of a.filter((t) => `${t.name} ${t.paper.w} ${t.paper.h} ${t.format || ''} ${t.paper.cols * t.paper.rows}`.toLowerCase().includes(q) && (!$('brand').value || $('brand').value === (t.brand || 'Custom')) && (!$('formatfilter').value || $('formatfilter').value === (t.format || 'Custom')) && (!$('onlyfav').checked || fav.has(key(t))))) {
            const b = document.createElement('button');
            b.textContent = `${fav.has(key(t)) ? '★ ' : ''}${t.name} — ${+t.paper.w.toFixed(3)} × ${+t.paper.h.toFixed(3)} mm`;
            b.classList.toggle('active', chosen === t);
            b.onclick = () => { chosen = t; $('catalogpreview').innerHTML = `<strong>${esc(t.name)}</strong>` + _b1x(t.paper); $('favorite').disabled = false; $('ok').disabled = !_bl(t.paper); list(); };
            $('results').append(b);
        }
    };
    $('favorite').onclick = () => {
        if (!chosen)
            return;
        const k = key(chosen);
        fav.has(k) ? fav.delete(k) : fav.add(k);
        localStorage.setItem('templateFavorites', JSON.stringify([...fav]));
        list();
    };
    for (const k of ['search', 'brand', 'formatfilter', 'onlyfav'])
        $(k).oninput = list;
    list();
}
function _b20() {
    _b1u('Numbering', '<label class="field">Prefix<input id="prefix" value="INV-"></label><label class="field">Suffix<input id="suffix"></label>' + [['Start', 1], ['Step', 1], ['Digits', 5], ['Record count', 10], ['Repetitions', 1]].map(([k, v]) => _b11(String(k), String(k), v)).join(''), () => {
        const v = (k) => +($('dialog').querySelector(`[data-key="${k}"]`).value);
        const n = v('Record count'), repeat = v('Repetitions');
        if (!Number.isInteger(n) || n < 1 || n > 100000 || !Number.isInteger(repeat) || repeat < 1 || n * repeat > 100000 || v('Digits') < 1 || v('Digits') > 15) {
            alert('Invalid numbering');
            return;
        }
        _b0();
        p.data_columns = ['Number', 'Quantity'];
        printSelection.clear();
        p.data = Array.from({ length: n }, (_, i) => ({ Number: $('prefix').value + String(v('Start') + i * v('Step')).padStart(v('Digits'), '0') + $('suffix').value, Quantity: String(repeat) }));
        $('dialog').close();
        _b17();
    });
}
function _b21(text, sep) {
    text = text.replace(/^\ufeff/, '');
    sep = sep ?? [';', ',', '\t'].sort((a, b) => text.split('\n')[0].split(b).length - text.split('\n')[0].split(a).length)[0];
    const rows = [];
    let row = [], v = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === '"') {
            if (quoted && text[i + 1] === '"') {
                v += '"';
                i++;
            }
            else
                quoted = !quoted;
        }
        else if (c === sep && !quoted) {
            row.push(v);
            v = '';
        }
        else if (c === '\n' && !quoted) {
            row.push(v.replace(/\r$/, ''));
            rows.push(row);
            row = [];
            v = '';
        }
        else
            v += c;
    }
    if (v || row.length) {
        row.push(v.replace(/\r$/, ''));
        rows.push(row);
    }
    return rows.filter(r => r.some(Boolean));
}
function _b22(raw, header) {
    const n = raw.reduce((m, r) => Math.max(m, r.length), 0), names = [];
    for (let i = 0; i < n; i++) {
        let base = (header ? raw[0]?.[i]?.trim() : '') || `Column ${i + 1}`;
        if (/[{}]/.test(base))
            base = `Column ${i + 1}`;
        let k = base, j = 2;
        while (names.includes(k))
            k = base + ' ' + j++;
        names.push(k);
    }
    return names;
}
function _b23(values, text) {
    let raw = values, cols = [], rows = [];
    _b1u('Import data', `<label><input type="checkbox" id="iheader"> First row contains column names</label>${text === undefined ? '' : `<label>Delimiter <select id="isep"><option value="auto">Auto detect</option><option value=",">Comma</option><option value=";">Semicolon</option><option value="tab">Tab</option><option value="single">One column</option></select></label>`}<p>Double-click a column heading to rename it.</p><div id="ipreview"></div><p id="icount"></p>`, () => {
        _b0();
        p.data_columns = cols.slice();
        printSelection.clear();
        p.data = rows.map(r => Object.fromEntries(cols.map((k, i) => [k, r[i] ?? ''])));
        $('dialog').close();
        openSections = Array.from(new Set([...openSections, 'Data']));
        const ds = Array.from($('side').querySelectorAll('details')).find((d) => d.querySelector('summary')?.textContent === 'Data');
        if (ds)
            ds.open = true;
        _b17();
    });
    const paint = () => {
        $('ipreview').innerHTML = _b25(rows.slice(0, 100).map(r => Object.fromEntries(cols.map((k, i) => [k, r[i] ?? '']))), cols);
        $('icount').textContent = `${rows.length} records · ${cols.length} columns`;
        $('ipreview').querySelectorAll('thead th').forEach((el, i) => {
            if (i)
                el.ondblclick = () => {
                    const k = prompt('Column name', cols[i - 1])?.trim();
                    if (k && !/[{}]/.test(k) && !cols.includes(k)) {
                        cols[i - 1] = k;
                        paint();
                    }
                };
        });
    };
    const refresh = () => {
        if (text !== undefined) {
            const v = $('isep').value;
            raw = _b21(text, v === 'auto' ? undefined : v === 'tab' ? '\t' : v === 'single' ? '\x1f' : v);
        }
        raw = raw.filter(r => r.some(Boolean));
        const h = $('iheader').checked;
        cols = _b22(raw, h);
        rows = h ? raw.slice(1) : raw;
        paint();
    };
    $('iheader').onchange = refresh;
    if (text !== undefined)
        $('isep').onchange = refresh;
    refresh();
}
function _b24() { return Array.from(new Set([...(p.data_columns || []), ...p.data.flatMap((r) => Object.keys(r))])); }
function _b25(rows, cols, offset = 0, editable = false) { return `<div class="data-scroll"><table class="data-grid"><thead><tr><th>#</th>${cols.map(k => `<th>${esc(k)}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr><th>${offset + i + 1}</th>${cols.map((k, j) => `<td>${editable ? `<input data-row="${offset + i}" data-col="${j}" value="${esc(r[k] ?? '')}">` : esc(r[k] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
function _b26() {
    let rows = clone(p.data), cols = _b24();
    if (!cols.length)
        cols.push('Number', 'Quantity');
    const renames = Object.create(null);
    let pg = 0, selectedRow = -1, selectedCol = -1;
    const limit = 100;
    _b1u('Imported data', `<div class="data-nav"><button id="dprev">Previous</button><span id="dcount"></span><button id="dnext">Next</button><button id="dadd">Add row</button><button id="ddel">Delete row</button><button id="dcadd">Add column</button><button id="drename">Rename column</button><button id="dcdel">Delete column</button><button id="dleft">Move column left</button><button id="dright">Move column right</button><button id="dpaste">Paste table</button><textarea id="dpastebox" hidden placeholder="Paste tab-separated cells here"></textarea><button id="dpasteapply" hidden>Append pasted rows</button><button id="dexport">Export CSV</button></div><div id="dtable"></div><p>Double-click a heading to rename it. Select a cell or heading to edit its column. Quantity specifies copies.</p>`, () => {
        _b0();
        for (const es of [p.master, ...Object.values(p.overrides)])
            for (const e of es) {
                if (e.qr_fields) {
                    for (const k of Object.keys(e.qr_fields))
                        e.qr_fields[k] = String(e.qr_fields[k]).replace(/\{\{([^{}]+)\}\}/g, (m, k) => Object.hasOwn(renames, k) ? '{{' + renames[k] + '}}' : m);
                    e.value = qrPayload(e.qr_type, e.qr_fields);
                }
                for (const key of ['value', 'rich_html'])
                    if (typeof e[key] === 'string')
                        e[key] = e[key].replace(/\{\{([^{}]+)\}\}/g, (m, k) => { const old = Object.keys(renames).find(x => (key === 'rich_html' ? esc(x) : x) === k); return old === undefined ? m : '{{' + (key === 'rich_html' ? esc(renames[old]) : renames[old]) + '}}'; });
            }
        p.data_columns = cols.slice();
        printSelection.clear();
        p.data = rows.map((r) => Object.fromEntries(cols.map(k => [k, r[k] ?? ''])));
        $('dialog').close();
        _b17();
    });
    const nameInput = (old = '') => {
        const n = prompt('Column name', old)?.trim();
        if (!n || /[{}]/.test(n) || cols.includes(n))
            return '';
        return n;
    };
    const rename = () => {
        if (selectedCol < 0)
            return;
        const old = cols[selectedCol], n = nameInput(old);
        if (!n)
            return;
        const original = Object.keys(renames).find(k => renames[k] === old) || old;
        renames[original] = n;
        cols[selectedCol] = n;
        rows.forEach((r) => { Object.defineProperty(r, n, { value: r[old] ?? '', writable: true, enumerable: true, configurable: true }); delete r[old]; });
        refresh();
    };
    const refresh = () => {
        pg = Math.max(0, Math.min(pg, Math.ceil(rows.length / limit) - 1));
        $('dcount').textContent = `${rows.length} records · Page ${pg + 1} / ${Math.max(1, Math.ceil(rows.length / limit))}`;
        $('dprev').disabled = pg === 0;
        $('dnext').disabled = (pg + 1) * limit >= rows.length;
        $('dtable').innerHTML = _b25(rows.slice(pg * limit, (pg + 1) * limit), cols, pg * limit, true);
        $('dtable').querySelectorAll('input').forEach((el) => { el.onfocus = () => { selectedRow = +el.dataset.row; selectedCol = +el.dataset.col; }; el.oninput = () => { rows[+el.dataset.row][cols[+el.dataset.col]] = el.value; }; });
        $('dtable').querySelectorAll('thead th').forEach((el, i) => {
            if (i) {
                el.onclick = () => { selectedCol = i - 1; el.style.outline = '2px solid #398ddd'; };
                el.ondblclick = rename;
            }
        });
    };
    $('dprev').onclick = () => { pg--; refresh(); };
    $('dnext').onclick = () => { pg++; refresh(); };
    $('dadd').onclick = () => { rows.push(Object.fromEntries(cols.map(k => [k, '']))); pg = Math.floor((rows.length - 1) / limit); refresh(); };
    $('ddel').onclick = () => {
        if (selectedRow >= 0 && selectedRow < rows.length) {
            rows.splice(selectedRow, 1);
            selectedRow = -1;
            refresh();
        }
    };
    $('dcadd').onclick = () => {
        const n = nameInput();
        if (n) {
            cols.push(n);
            rows.forEach((r) => Object.defineProperty(r, n, { value: '', writable: true, enumerable: true, configurable: true }));
            refresh();
        }
    };
    $('drename').onclick = rename;
    $('dcdel').onclick = () => {
        if (selectedCol >= 0 && cols.length > 1 && confirm('Delete column? Linked fields may no longer resolve.')) {
            const k = cols.splice(selectedCol, 1)[0];
            rows.forEach((r) => delete r[k]);
            selectedCol = -1;
            refresh();
        }
    };
    const move = (d) => {
        const j = selectedCol + d;
        if (selectedCol >= 0 && j >= 0 && j < cols.length) {
            [cols[selectedCol], cols[j]] = [cols[j], cols[selectedCol]];
            selectedCol = j;
            refresh();
        }
    };
    $('dleft').onclick = () => move(-1);
    $('dright').onclick = () => move(1);
    $('dpaste').onclick = () => { $('dpastebox').hidden = false; $('dpasteapply').hidden = false; $('dpastebox').focus(); };
    $('dpasteapply').onclick = () => {
        const t = $('dpastebox').value;
        if (t) {
            for (const r of _b21(t, '\t')) {
                while (cols.length < r.length) {
                    let n = cols.length + 1;
                    while (cols.includes('Column ' + n))
                        n++;
                    cols.push('Column ' + n);
                }
                rows.push(Object.fromEntries(cols.map((k, i) => [k, r[i] ?? ''])));
            }
            $('dpastebox').value = '';
            $('dpastebox').hidden = true;
            $('dpasteapply').hidden = true;
            refresh();
        }
    };
    $('dexport').onclick = () => { const quote = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"'; const blob = new Blob(['\ufeff' + [cols, ...rows.map((r) => cols.map(k => r[k]))].map(r => r.map(quote).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'data.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    refresh();
}
function _b27() { const cols = _b24(); return cols.length ? `<div class="data-picker"><label>Data field <select id="datafield">${cols.map((k, i) => `<option value="${i}">${esc(k)}</option>`).join('')}</select></label><button id="insertfield">Insert field</button><span id="fieldexample"></span></div>` : ''; }
function _b28() {
    const err = _ba();
    if (err) {
        alert(err);
        return;
    }
    const plan = _b6(), d = p.paper;
    if (d.left + p.dx < 0 || d.top + p.dy < 0 || d.left + p.dx + d.cols * d.w + (d.cols - 1) * d.gx > d.pw + .001 || d.top + p.dy + d.rows * d.h + (d.rows - 1) * d.gy > d.ph + .001) {
        alert('Labels extend beyond paper.');
        return;
    }
    let style = document.getElementById('printstyle');
    if (!style) {
        style = document.createElement('style');
        style.id = 'printstyle';
        document.head.append(style);
    }
    style.textContent = `@page{size:${d.pw}mm ${d.ph}mm;margin:0}@media print{#printout .print-sheet{position:relative;width:${d.pw - .1}mm;height:${d.ph - .1}mm;overflow:hidden;break-inside:avoid;break-after:page;page-break-after:always}#printout .print-sheet:last-child{break-after:auto;page-break-after:auto}#printout .print-sheet>svg{position:absolute;top:0;left:0;width:${d.pw}mm;height:${d.ph}mm;break-after:auto;page-break-after:auto}}`;
    $('printout').innerHTML = Array.from({ length: plan.total }, (_, i) => `<div class="print-sheet"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${d.pw} ${d.ph}" style="width:${d.pw}mm;height:${d.ph}mm">${_bw(true, i % plan.n, true)}</svg></div>`).join('');
    $('printout').style.display = 'block';
    $('printout').style.position = 'absolute';
    $('printout').style.left = '-100000px';
    _bx($('printout'));
    $('printout').removeAttribute('style');
    window.print();
}
function _b29() { _b1u('CatLabel Studio Web ' + VERSION, '<div class="rich-tools"><button id="ab1">About</button><button id="ab2">Credits</button><button id="ab3">Licenses</button></div><section id="abbody"></section>', () => $('dialog').close()); const pages = ['<h2>CatLabel Studio Web</h2><p>Universal Label Design & Printing</p><p>Version ' + VERSION + '</p><p>Application license: Not yet determined</p>', '<p>Application Idea: Davor</p><p>Project Lead & Maintainer: Davor</p><p>Development Assistance: ChatGPT (OpenAI)</p><p>Technology: TypeScript / SVG</p><p>Label Template Database: gLabels — Jaye Evins</p>', '<p>Application license: Not yet determined</p><p><a href="LICENSE.txt" target="_blank">gLabels template license</a></p><p><a href="QR-LICENSE.txt" target="_blank">QR encoder license</a></p>']; pages.forEach((v, i) => $('ab' + (i + 1)).onclick = () => $('abbody').innerHTML = v); $('ab1').click(); $('cancel').hidden = true; $('ok').textContent = 'Close'; }
function _b2a() {
    try {
        return JSON.parse(localStorage.getItem('recentProjects') || '[]');
    }
    catch {
        return [];
    }
}
function _b2b(n, v) {
    try {
        const a = [{ name: n, project: clone(v) }, ..._b2a().filter(r => r.name !== n)].slice(0, 10);
        localStorage.setItem('recentProjects', JSON.stringify(a));
        _b2c();
    }
    catch {
        console.warn('Recent project storage full');
    }
}
function _b2c() {
    const el = $('recent');
    el.replaceChildren();
    for (const r of _b2a()) {
        const b = document.createElement('button');
        b.textContent = r.name;
        b.onclick = () => {
            if (_bn())
                _bm(clone(r.project), r.name);
        };
        el.append(b);
    }
}
function _b2d() {
    if (!_bn())
        return;
    p = null;
    dirty = false;
    selected = -1;
    multi.clear();
    $('editor').hidden = true;
    $('welcome').hidden = false;
    document.title = 'CatLabel Studio Web';
    _b2c();
}
function save() {
    if (!p)
        return;
    const n = prompt('Project filename', name);
    if (!n)
        return;
    name = n.endsWith('.catlabel') ? n : n + '.catlabel';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(p)], { type: 'application/json' }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    dirty = false;
    _b2b(name, p);
    _b17();
}
$('new').onclick = $('wn').onclick = () => _b1y();
$('open').onclick = $('wo').onclick = () => {
    if (_bn())
        $('file').click();
};
$('templates').onclick = $('wt').onclick = () => _b1z().catch(e => alert(e.message));
$('save').onclick = save;
$('undo').onclick = _b1;
$('redo').onclick = _b2;
$('fit').onclick = fit;
$('fitactive').onclick = _b10;
$('actual').onclick = () => { zoom = 1; _by(); };
$('zoom').onchange = () => { zoom = Math.max(.01, Math.min(64, (+$('zoom').value || 100) / 100)); _by(); };
$('plus').onclick = () => { zoom = Math.min(64, zoom * 1.25); _by(); };
$('minus').onclick = () => { zoom = Math.max(.01, zoom / 1.25); _by(); };
$('design').onclick = () => { preview = false; page = p.target ? Math.floor((p.target - 1) / cap()) : 0; _b17(); fit(); };
$('preview').onclick = () => {
    if (printScope === 1 && p.target)
        sourcePage = Math.floor((p.target - 1) / cap());
    preview = true;
    selectPrint = false;
    page = 0;
    tool = 'select';
    _b17();
    fit();
};
$('theme').onclick = () => { document.body.classList.toggle('light'); localStorage.setItem('theme', document.body.classList.contains('light') ? 'light' : 'dark'); };
if (localStorage.getItem('theme') === 'light')
    document.body.classList.add('light');
$('about').onclick = () => _b29();
$('file').onchange = async () => {
    const f = $('file').files[0];
    if (f)
        try {
            _bm(JSON.parse(await f.text()), f.name);
            _b2b(f.name, p);
        }
        catch (e) {
            alert(e.message);
        }
    $('file').value = '';
};
$('csv').onchange = async () => {
    const f = $('csv').files[0];
    if (f && p) {
        try {
            if (/\.(xlsx|ods)$/i.test(f.name))
                _b23(await readSpreadsheet(f));
            else
                _b23([], await f.text());
        }
        catch (e) {
            alert('Import: ' + e.message);
        }
    }
    $('csv').value = '';
};
$('image').onchange = () => {
    const f = $('image').files[0];
    if (f && p && selected >= 0) {
        const project = p, index = selected, target = p.target;
        const reader = new FileReader();
        reader.onload = async () => {
            let image = String(reader.result).split(',')[1];
            try {
                if (/\.svg$/i.test(f.name) || f.type === 'image/svg+xml')
                    image = encodeSvg(cleanSvg(await f.text()));
                const ratio = await _b1f({ image });
                if (p !== project || selected !== index || p.target !== target || _be()[index]?.kind !== 'image')
                    return;
                _b0();
                const e = _bf()[index], fresh = !e.image;
                e.image = image;
                if (fresh) {
                    e.image_keep_proportions = true;
                    e.w = Math.min(e.w, e.h * ratio);
                    e.h = e.w / ratio;
                    _b1g(e);
                }
                _b17();
            }
            catch (err) {
                alert(err.message);
            }
        };
        reader.readAsDataURL(f);
    }
    $('image').value = '';
};
$('closeproject').onclick = _b2d;
$('clearrecent').onclick = () => { localStorage.removeItem('recentProjects'); _b2c(); };
_b2c();
$('welcome').querySelector('h1').insertAdjacentHTML('afterend', `<p>Version ${VERSION}</p>`);
window.addEventListener('keydown', (e) => {
    if (!$('dialog').open && (e.ctrlKey || e.metaKey) && !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) && !e.target.isContentEditable) {
        const k = e.key.toLowerCase();
        if (k === 'n' || k === 'o' || k === 'w') {
            e.preventDefault();
            if (k === 'n')
                _b1y();
            else if (k === 'o') {
                if (_bn())
                    $('file').click();
            }
            else if (p)
                _b2d();
            return;
        }
    }
    if (!p || $('dialog').open || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.target.isContentEditable)
        return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
        const map = { a: _b1o, c: copy, v: _b1t, x: () => { copy(); _b1p(); }, z: e.shiftKey ? _b2 : _b1, y: _b2, s: save, d: () => { copy(); _b1t(); }, '0': fit, '1': () => { zoom = 1; _by(); } };
        if (map[k]) {
            e.preventDefault();
            map[k]();
        }
    }
    else if (k === 'delete')
        _b1p();
    else if (k === 'escape' && !preview)
        _b1n([]);
    else if (['v', 'z', 'h'].includes(k)) {
        tool = { v: 'select', z: 'zoom', h: 'hand' }[k];
        _b18();
        _by();
    }
});
sheet.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (tool === 'zoom') {
        zoom = Math.max(.01, zoom / 1.4);
        _by();
        return;
    }
    if (!p || preview)
        return;
    const posHit = hit(xy(e));
    if (posHit >= 0 && p.target) {
        const next = page * cap() + posHit + 1;
        if (next !== p.target) {
            multi.clear();
            selected = -1;
        }
        p.target = next;
        lastIndividual = p.target;
    }
    const obj = e.target.closest('[data-element]');
    if (obj) {
        const i = +obj.dataset.element;
        if (!_b1m().includes(i)) {
            multi.clear();
            selected = i;
        }
    }
    else if (posHit >= 0) {
        selected = -1;
        multi.clear();
    }
    _b17();
    document.querySelector('.context')?.remove();
    const m = document.createElement('div');
    m.className = 'context';
    m.style.left = Math.min(e.clientX, innerWidth - 130) + 'px';
    m.style.top = Math.min(e.clientY, innerHeight - 350) + 'px';
    for (const [label, fn] of [['Select All', _b1o], ['Deselect All', () => _b1n([])], ['Copy', copy], ['Cut', () => { copy(); _b1p(); }], ['Paste', _b1t], ['Copy object to label', () => _b1r()], ['Copy label', () => _b1r(true)], ['Reset individual design', _b1s], ['Edit', edit], ['Undo', _b1], ['Redo', _b2], ['Delete', _b1p]]) {
        const b = document.createElement('button');
        b.textContent = label;
        b.onclick = () => { m.remove(); fn(); };
        m.append(b);
    }
    document.body.append(m);
    setTimeout(() => document.addEventListener('pointerdown', (ev) => {
        if (!m.contains(ev.target))
            m.remove();
    }, { once: true }), 0);
});
window.addEventListener('beforeunload', e => {
    if (dirty) {
        e.preventDefault();
        e.returnValue = '';
    }
});
function _b2f(e, r, w, h) {
    const levels = { L: 1, M: 0, Q: 3, H: 2 }, q = new QRCode(-1, levels[e.qr_ecc] ?? 1);
    q.addData(Array.from(new TextEncoder().encode(qrValue(e, r)), b => String.fromCharCode(b)).join(''));
    q.make();
    const n = q.getModuleCount(), quiet = Math.max(0, Math.min(20, Math.floor(Number(e.qr_quiet ?? 4) || 0))), u = Math.min(w, h) / (n + 2 * quiet), ox = (w - n * u) / 2, oy = (h - n * u) / 2;
    let path = '';
    for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++)
            if (q.isDark(y, x))
                path += `M${ox + x * u} ${oy + y * u}h${u}v${u}h-${u}z`;
    return `${e.qr_transparent ? '' : `<rect width="${w}" height="${h}" fill="${esc(e.qr_background || '#ffffff')}"/>`}<path d="${path}" fill="${esc(e.color || '#000000')}"/>`;
}
function _b2g(e, newObject = false) {
    let committed = false;
    let step = 0, kind = Object.hasOwn(QR_TYPES, e.qr_type) ? e.qr_type : 'custom', fields = clone(e.qr_fields || { text: e.value || '' }), appearance = { qr_ecc: e.qr_ecc || 'L', qr_quiet: e.qr_quiet ?? 4, color: e.color || '#000000', qr_background: e.qr_background || '#ffffff', qr_transparent: !!e.qr_transparent }, last = null;
    const row = _bc()[Math.max(0, p.target - 1)] || {};
    _b1u('QR Code Wizard', '<div id="qrbody"></div>', () => { });
    const dlg = $('dialog');
    dlg.classList.add('qr-dialog');
    if (newObject)
        dlg.addEventListener('close', () => {
            if (!committed && p) {
                const list = _bf(), i = list.indexOf(e);
                if (i >= 0) {
                    list.splice(i, 1);
                    selected = -1;
                    multi.clear();
                    _b17();
                }
            }
        }, { once: true });
    const back = document.createElement('button');
    back.textContent = 'Back';
    $('cancel').after(back);
    const collect = () => {
        if (step === 1) {
            for (const input of Array.from($('qrbody').querySelectorAll('[data-qr]')))
                fields[input.dataset.qr] = input.type === 'checkbox' ? String(input.checked) : input.value;
        }
        if (step === 2) {
            appearance = { qr_ecc: $('qecc').value, qr_quiet: Math.max(0, Math.min(20, Math.floor(+$('qquiet').value || 0))), color: $('qfg').value, qr_background: $('qbg').value, qr_transparent: $('qtransparent').checked };
        }
    };
    const draft = () => ({ ...appearance, qr_type: kind, qr_fields: clone(fields), value: qrPayload(kind, fields) });
    const update = () => {
        collect();
        try {
            const d = draft();
            $('qrpreview').innerHTML = `<svg viewBox="0 0 250 250" aria-label="QR code preview">${_b2f(d, row, 250, 250)}</svg>`;
            $('qrwarning').textContent = '';
            $('ok').disabled = !d.value;
        }
        catch {
            $('qrpreview').textContent = 'Invalid or too long QR content';
            $('ok').disabled = true;
        }
    };
    const paint = () => {
        last = null;
        const icons = { text: 'T', url: '↗', wifi: '≋', email: '@', phone: '☎', sms: '✉', contact: '▣', geo: '⌖', calendar: '▦', custom: '{ }' };
        let body = `<h3>${['1 / 3 — QR Code Type', '2 / 3 — Content', '3 / 3 — Appearance'][step]}</h3>`;
        if (step === 0)
            body += `<div class="qr-types">${Object.entries(QR_TYPES).map(([k, [label]]) => `<button data-type="${k}" class="${kind === k ? 'active' : ''}"><span>${icons[k]}</span>${label}</button>`).join('')}</div>`;
        if (step === 1)
            body += `<div class="qr-fields">${QR_TYPES[kind][1].map(([k, label]) => `<label class="field">${label}${k === 'security' ? `<select data-qr="${k}">${['WPA', 'WEP', 'nopass'].map(v => `<option ${v === (fields[k] || 'WPA') ? 'selected' : ''}>${v}</option>`).join('')}</select>` : k === 'hidden' ? `<input data-qr="${k}" type="checkbox" ${fields[k] === 'true' ? 'checked' : ''}>` : ['text', 'message', 'description'].includes(k) ? `<textarea data-qr="${k}">${esc(fields[k] || '')}</textarea>` : `<input data-qr="${k}" type="${k === 'password' ? 'password' : 'text'}" value="${esc(fields[k] || '')}">`}</label>`).join('')}</div>${_b27()}${kind === 'wifi' ? '<p>Wi-Fi credentials are stored in the project and readable from the QR code.</p>' : ''}`;
        if (step === 2)
            body += `<div class="qr-appearance"><section><label class="field">Error correction<select id="qecc">${['L', 'M', 'Q', 'H'].map(v => `<option ${v === appearance.qr_ecc ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="field">Quiet zone (modules)<input id="qquiet" type="number" min="0" max="20" value="${appearance.qr_quiet}"></label><label class="field">Foreground<input id="qfg" type="color" value="${esc(appearance.color)}"></label><label class="field">Background<input id="qbg" type="color" value="${esc(appearance.qr_background)}"></label><label><input id="qtransparent" type="checkbox" ${appearance.qr_transparent ? 'checked' : ''}> Transparent background</label><p>Use dark modules, a light background and at least 4 quiet-zone modules for reliable scanning.</p></section><section><div id="qrpreview"></div><p id="qrwarning"></p></section></div>`;
        $('qrbody').innerHTML = body;
        back.disabled = step === 0;
        $('ok').textContent = step === 2 ? 'Finish' : 'Next';
        $('ok').disabled = false;
        if (step === 0)
            for (const b of Array.from($('qrbody').querySelectorAll('[data-type]')))
                b.onclick = () => {
                    if (kind !== b.dataset.type) {
                        kind = b.dataset.type;
                        fields = {};
                    }
                    paint();
                };
        if (step === 1) {
            const inputs = Array.from($('qrbody').querySelectorAll('input[type=text],input[type=password],textarea'));
            last = inputs[0];
            for (const input of inputs)
                input.onfocus = () => last = input;
            if ($('insertfield')) {
                $('insertfield').onclick = () => {
                    if (last) {
                        last.setRangeText('{{' + _b24()[+$('datafield').value] + '}}', last.selectionStart, last.selectionEnd, 'end');
                        last.focus();
                    }
                };
                const show = () => { $('fieldexample').textContent = 'Example: ' + String(row[_b24()[+$('datafield').value]] ?? ''); };
                $('datafield').onchange = show;
                show();
            }
        }
        if (step === 2) {
            for (const k of ['qecc', 'qquiet', 'qfg', 'qbg', 'qtransparent'])
                $(k).oninput = update;
            update();
        }
    };
    back.onclick = () => { collect(); step--; paint(); };
    $('ok').onclick = () => {
        collect();
        if (step < 2) {
            step++;
            paint();
            return;
        }
        if ($('ok').disabled)
            return;
        _b0();
        Object.assign(_bf()[selected], draft());
        committed = true;
        dlg.close();
        _b17();
    };
    paint();
}
