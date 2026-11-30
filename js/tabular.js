async function zipFiles(file) {
    const bytes = new Uint8Array(await file.arrayBuffer()), v = new DataView(bytes.buffer);
    let end = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
        if (v.getUint32(i, true) === 0x06054b50) {
            end = i;
            break;
        }
    }
    if (end < 0)
        throw Error('Invalid ZIP spreadsheet');
    const count = v.getUint16(end + 10, true), decoder = new TextDecoder();
    let pos = v.getUint32(end + 16, true);
    const entries = new Map();
    for (let i = 0; i < count; i++) {
        if (v.getUint32(pos, true) !== 0x02014b50)
            throw Error('Invalid ZIP directory');
        const len = v.getUint16(pos + 28, true), extra = v.getUint16(pos + 30, true), comment = v.getUint16(pos + 32, true);
        const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + len));
        entries.set(name, { method: v.getUint16(pos + 10, true), compressed: v.getUint32(pos + 20, true), size: v.getUint32(pos + 24, true), offset: v.getUint32(pos + 42, true) });
        pos += 46 + len + extra + comment;
    }
    return async (name) => {
        const e = entries.get(name);
        if (!e)
            return null;
        if (e.size > 64 * 1024 * 1024)
            throw Error('Spreadsheet part too large');
        if (v.getUint32(e.offset, true) !== 0x04034b50)
            throw Error('Invalid ZIP entry');
        const start = e.offset + 30 + v.getUint16(e.offset + 26, true) + v.getUint16(e.offset + 28, true);
        const data = bytes.slice(start, start + e.compressed);
        let out;
        if (e.method === 0)
            out = data;
        else if (e.method === 8) {
            const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
            out = new Uint8Array(await new Response(stream).arrayBuffer());
        }
        else
            throw Error('Unsupported ZIP compression');
        if (out.length !== e.size)
            throw Error('ZIP size mismatch');
        return decoder.decode(out);
    };
}
function xml(text) {
    if (!text)
        throw Error('Missing spreadsheet data');
    const d = new DOMParser().parseFromString(text, 'application/xml');
    if (d.querySelector('parsererror'))
        throw Error('Invalid spreadsheet XML');
    return d;
}
const nodes = (el, n) => Array.from(el.getElementsByTagNameNS('*', n));
const attr = (e, n) => Array.from(e.attributes).find(a => a.localName === n)?.value || '';
export async function readSpreadsheet(file) {
    const get = await zipFiles(file);
    const rows = [];
    if (file.name.toLowerCase().endsWith('.ods')) {
        const doc = xml(await get('content.xml')), table = nodes(doc, 'table')[0];
        if (!table)
            throw Error('No worksheet');
        for (const row of nodes(table, 'table-row')) {
            const cells = [];
            for (const c of Array.from(row.children)) {
                if (!['table-cell', 'covered-table-cell'].includes(c.localName))
                    continue;
                const value = nodes(c, 'p').map(p => p.textContent || '').join('\n') || attr(c, 'string-value') || attr(c, 'value');
                const repeat = Math.min(1000, Math.max(1, +attr(c, 'number-columns-repeated') || 1));
                for (let j = 0; j < repeat && cells.length < 1000; j++)
                    cells.push(value);
            }
            if (cells.some(Boolean)) {
                const repeat = Math.min(10000, Math.max(1, +attr(row, 'number-rows-repeated') || 1));
                for (let j = 0; j < repeat && rows.length < 100000; j++)
                    rows.push(cells.slice());
            }
        }
    }
    else {
        const wb = xml(await get('xl/workbook.xml')), sheets = nodes(wb, 'sheet'), view = nodes(wb, 'workbookView')[0], sheet = sheets[+(view?.getAttribute('activeTab') || 0)] || sheets[0];
        if (!sheet)
            throw Error('No worksheet');
        const rid = attr(sheet, 'id'), rels = xml(await get('xl/_rels/workbook.xml.rels')), rel = nodes(rels, 'Relationship').find(e => attr(e, 'Id') === rid);
        if (!rel)
            throw Error('Missing worksheet relationship');
        const target = attr(rel, 'Target'), path = target.startsWith('/') ? target.slice(1) : 'xl/' + target;
        const ss = await get('xl/sharedStrings.xml'), strings = ss ? nodes(xml(ss), 'si').map(e => nodes(e, 't').map(t => t.textContent || '').join('')) : [];
        for (const row of nodes(xml(await get(path)), 'row')) {
            const cells = [];
            for (const c of nodes(row, 'c')) {
                const ref = attr(c, 'r'), letters = ref.match(/^[A-Z]+/)?.[0] || 'A';
                let idx = 0;
                for (const l of letters)
                    idx = idx * 26 + l.charCodeAt(0) - 64;
                idx--;
                if (idx >= 1000)
                    continue;
                while (cells.length <= idx)
                    cells.push('');
                const type = attr(c, 't'), value = nodes(c, 'v')[0]?.textContent || '';
                cells[idx] = type === 's' ? strings[+value] || '' : type === 'inlineStr' ? nodes(c, 't').map(t => t.textContent || '').join('') : type === 'b' ? (value === '1' ? 'TRUE' : 'FALSE') : value;
            }
            rows.push(cells);
            if (rows.length >= 100000)
                break;
        }
    }
    return rows;
}
