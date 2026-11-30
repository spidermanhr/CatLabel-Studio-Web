export const SYMBOLS = { "Triangle": "M12 2 L22 21 H2 Z", "Diamond": "M12 1 L23 12 L12 23 L1 12 Z", "Star": "M12 1 L15 8 L23 9 L17 15 L19 23 L12 19 L5 23 L7 15 L1 9 L9 8 Z", "Heart": "M12 22 C8 18 1 13 1 7 A6 6 0 0 1 12 5 A6 6 0 0 1 23 7 C23 13 16 18 12 22 Z", "Hexagon": "M6 2 H18 L23 12 L18 22 H6 L1 12 Z", "Arrow right": "M1 9 H14 V3 L23 12 L14 21 V15 H1 Z", "Arrow left": "M23 9 H10 V3 L1 12 L10 21 V15 H23 Z", "Arrow up": "M9 23 V10 H3 L12 1 L21 10 H15 V23 Z", "Arrow down": "M9 1 V14 H3 L12 23 L21 14 H15 V1 Z", "Check mark": "M1 12 L5 8 L10 14 L19 3 L23 6 L10 22 Z", "Cross": "M4 1 L12 9 L20 1 L23 4 L15 12 L23 20 L20 23 L12 15 L4 23 L1 20 L9 12 L1 4 Z", "Lightning": "M13 1 L3 14 H10 L8 23 L21 9 H14 L16 1 Z", "Rounded rectangle": "M5 2 H19 Q22 2 22 5 V19 Q22 22 19 22 H5 Q2 22 2 19 V5 Q2 2 5 2 Z", "Pentagon": "M12 1 L23 9 L19 22 H5 L1 9 Z" };
const tags = new Set('svg g path rect circle ellipse line polyline polygon defs linearGradient radialGradient stop clipPath title desc'.split(' '));
const attrs = new Set('xmlns version baseProfile viewBox width height x y x1 y1 x2 y2 cx cy r rx ry d points transform fill stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset fill-rule clip-rule opacity fill-opacity stroke-opacity id gradientUnits gradientTransform offset stop-color stop-opacity fx fy fr spreadMethod clip-path clipPathUnits preserveAspectRatio'.split(' '));
const styleProps = new Set('fill stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset fill-rule clip-rule opacity fill-opacity stroke-opacity stop-color stop-opacity clip-path'.split(' '));
const safeValue = (v) => !/[\\{}<>]/.test(v) && (!/url\s*\(/i.test(v) || /^url\(#[A-Za-z0-9_.:-]+\)$/.test(v));
export function cleanSvg(raw) {
    if (raw.length > 4000000 || /<!\s*(DOCTYPE|ENTITY)/i.test(raw))
        throw Error('Unsupported SVG declaration or size');
    const doc = new DOMParser().parseFromString(raw, 'image/svg+xml'), root = doc.documentElement;
    if (root.localName !== 'svg' || root.namespaceURI !== 'http://www.w3.org/2000/svg' || doc.querySelector('parsererror'))
        throw Error('Invalid SVG');
    for (const n of Array.from(root.querySelectorAll('*')))
        if (n.localName === 'metadata' && n.namespaceURI === root.namespaceURI || n.namespaceURI === 'http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd' && n.localName === 'namedview')
            n.remove();
    for (const n of [root, ...Array.from(root.querySelectorAll('*'))]) {
        if (n.namespaceURI !== root.namespaceURI || !tags.has(n.localName))
            throw Error('Unsupported SVG element: ' + n.localName);
        for (const a of Array.from(n.attributes)) {
            if (a.namespaceURI === 'http://www.w3.org/2000/xmlns/')
                continue;
            if (['http://www.inkscape.org/namespaces/inkscape', 'http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd'].includes(a.namespaceURI || '')) {
                n.removeAttributeNode(a);
                continue;
            }
            if (a.name.startsWith('data-') || a.name.startsWith('aria-')) {
                n.removeAttributeNode(a);
                continue;
            }
            if (a.name === 'style') {
                for (const item of a.value.split(';')) {
                    if (!item.trim())
                        continue;
                    const m = item.match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/);
                    if (!m || !styleProps.has(m[1]) || !safeValue(m[2]))
                        throw Error('Unsupported SVG style: ' + item);
                    n.setAttribute(m[1], m[2]);
                }
                n.removeAttributeNode(a);
                continue;
            }
            if (!attrs.has(a.name) || (/url\s*\(/i.test(a.value) && !/^url\(#[A-Za-z0-9_.:-]+\)$/.test(a.value)))
                throw Error('Unsupported SVG attribute: ' + a.name);
        }
    }
    return new XMLSerializer().serializeToString(root);
}
export function encodeSvg(s) { return btoa(Array.from(new TextEncoder().encode(s), x => String.fromCharCode(x)).join('')); }
export function symbolSvg(name, color) { return encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="${SYMBOLS[name]}" fill="${color}"/></svg>`); }
const cache = new Map();
export function imageUri(e) {
    const b = String(e.image || '');
    if (cache.has(b))
        return cache.get(b);
    let prefix = '';
    try {
        prefix = atob(b.slice(0, Math.min(256, b.length))).trimStart();
    }
    catch { }
    let uri = '';
    if (prefix.startsWith('<') || prefix.startsWith('\ufeff')) {
        try {
            const raw = new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0)));
            uri = 'data:image/svg+xml;base64,' + encodeSvg(cleanSvg(raw));
        }
        catch { }
    }
    else if (b)
        uri = 'data:image/' + (b.startsWith('/9j/') ? 'jpeg' : b.startsWith('R0lG') ? 'gif' : b.startsWith('UklG') ? 'webp' : b.startsWith('Qk') ? 'bmp' : 'png') + ';base64,' + b;
    if (cache.size > 64)
        cache.clear();
    cache.set(b, uri);
    return uri;
}
