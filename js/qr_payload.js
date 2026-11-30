export const TYPES = {
    text: ['Plain text', [['text', 'Text']]], url: ['Website / URL', [['url', 'Website URL']]], wifi: ['Wi-Fi network', [['ssid', 'Network name (SSID)'], ['security', 'Security'], ['password', 'Password'], ['hidden', 'Hidden network']]], email: ['E-mail', [['email', 'E-mail address'], ['subject', 'Subject'], ['message', 'Message']]], phone: ['Phone number', [['phone', 'Phone number']]], sms: ['SMS', [['phone', 'Phone number'], ['message', 'Message']]], contact: ['Contact / vCard', [['first', 'First name'], ['last', 'Last name'], ['company', 'Company'], ['phone', 'Phone'], ['email', 'E-mail'], ['address', 'Address'], ['url', 'Website']]], geo: ['Location', [['lat', 'Latitude'], ['lon', 'Longitude']]], calendar: ['Calendar event', [['title', 'Event name'], ['start', 'Start (YYYYMMDDTHHMMSS)'], ['end', 'End (YYYYMMDDTHHMMSS)'], ['location', 'Location'], ['description', 'Description']]], custom: ['Custom content', [['text', 'Raw content']]]
};
export function substituteQR(s, r = {}) { return String(s ?? '').replace(/\{\{([^{}]+)\}\}/g, (m, k) => Object.hasOwn(r, k) ? String(r[k]) : m); }
export function payload(kind, fields, data = {}) {
    const g = (k, d = '') => substituteQR(fields[k] ?? d, data), enc = (s) => s.split(/(\{\{[^{}]+\}\})/).map(x => /^\{\{[^{}]+\}\}$/.test(x) ? x : encodeURIComponent(x).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())).join(''), wifi = (s) => s.replace(/[\\;,:"]/g, '\\$&'), line = (s) => s.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[;,]/g, '\\$&'), clean = (s) => s.replace(/[\r\n]/g, '');
    switch (kind) {
        case 'url': return g('url');
        case 'wifi': {
            let sec = g('security', 'WPA');
            if (!['WPA', 'WEP', 'nopass'].includes(sec))
                sec = 'WPA';
            return 'WIFI:T:' + sec + ';S:' + wifi(g('ssid')) + ';' + (sec !== 'nopass' ? 'P:' + wifi(g('password')) + ';' : '') + (g('hidden') === 'true' ? 'H:true;' : '') + ';';
        }
        case 'email': return 'mailto:' + clean(g('email')) + '?subject=' + enc(g('subject')) + '&body=' + enc(g('message'));
        case 'phone': return 'tel:' + clean(g('phone'));
        case 'sms': return 'SMSTO:' + clean(g('phone')) + ':' + g('message');
        case 'geo': return 'geo:' + clean(g('lat')) + ',' + clean(g('lon'));
        case 'contact': return ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + line(g('last')) + ';' + line(g('first')) + ';;;', 'FN:' + line((g('first') + ' ' + g('last')).trim()), 'ORG:' + line(g('company')), 'TEL:' + line(g('phone')), 'EMAIL:' + line(g('email')), 'ADR:;;' + line(g('address')) + ';;;;', 'URL:' + line(g('url')), 'END:VCARD'].join('\r\n');
        case 'calendar': return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CatLabel Studio//QR//EN', 'BEGIN:VEVENT', 'SUMMARY:' + line(g('title')), 'DTSTART:' + clean(g('start')), 'DTEND:' + clean(g('end')), 'LOCATION:' + line(g('location')), 'DESCRIPTION:' + line(g('description')), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
        default: return g('text');
    }
}
export function qrValue(e, data = {}) { return Object.hasOwn(TYPES, e.qr_type) && e.qr_fields && typeof e.qr_fields === 'object' ? payload(e.qr_type, e.qr_fields, data) : substituteQR(e.value, data); }
