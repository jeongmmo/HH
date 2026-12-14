// Local reader for the two HH daily workbook layouts. Only cached values
// are consumed. Formulas, hyperlinks and external data connections are inert.
const MB = 1024 ** 2;
const badFile = '엑셀 파일이 손상되었거나 지원하지 않는 형식입니다.';
const check = (valid, message = badFile) => { if (!valid) throw new Error(message); };

const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let i = 0; i < 8; i++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
  return value;
});

// Read the ZIP directory first. Only selected members are inflated, in chunks.
async function openArchive(file) {
  check(file.size >= 22 && file.size <= 96 * MB, '96MB 이하의 XLSX 파일을 선택해 주세요.');
  async function view(offset, size) {
    check(offset >= 0 && offset + size <= file.size);
    return new DataView(await file.slice(offset, offset + size).arrayBuffer());
  }
  const n = Math.min(file.size, 65535 + 22);
  const tail = await view(file.size - n, n);
  let end = n - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--;
  check(end >= 0 && tail.getUint16(end + 20, true) === n - end - 22);
  const count = tail.getUint16(end + 10, true);
  const size = tail.getUint32(end + 12, true);
  check(count <= 4096 && size <= 4 * MB);
  const dir = await view(tail.getUint32(end + 16, true), size);
  const entries = new Map();
  const decoder = new TextDecoder();
  for (let i = 0, p = 0; i < count; i++) {
    check(p + 46 <= size && dir.getUint32(p, true) === 0x02014b50);
    const len = dir.getUint16(p + 28, true);
    const next = p + 46 + len + dir.getUint16(p + 30, true) + dir.getUint16(p + 32, true);
    check(next <= size && !(dir.getUint16(p + 8, true) & 1));
    const name = decoder.decode(new Uint8Array(dir.buffer, p + 46, len));
    check(!entries.has(name));
    entries.set(name, {
      method: dir.getUint16(p + 10, true), crc: dir.getUint32(p + 16, true),
      packed: dir.getUint32(p + 20, true), raw: dir.getUint32(p + 24, true),
      offset: dir.getUint32(p + 42, true)
    });
    p = next;
  }

  async function* chunks(name, limit) {
    const entry = entries.get(name);
    check(entry && entry.raw <= limit && (entry.method === 0 || entry.method === 8));
    const local = await view(entry.offset, 30);
    check(local.getUint32(0, true) === 0x04034b50);
    const start = entry.offset + 30 + local.getUint16(26, true) + local.getUint16(28, true);
    check(start + entry.packed <= file.size);
    let stream = file.slice(start, start + entry.packed).stream();
    if (entry.method === 8) {
      try { stream = stream.pipeThrough(new DecompressionStream('deflate-raw')); }
      catch { throw new Error('XLSX 읽기를 지원하는 최신 브라우저에서 시도해 주세요.'); }
    }
    const reader = stream.getReader();
    const utf8 = new TextDecoder('utf-8', { fatal: true });
    let bytes = 0, crc = -1;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.length;
        check(bytes <= entry.raw);
        for (let i = 0; i < value.length; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ value[i]) & 255];
        yield utf8.decode(value, { stream: true });
      }
      check(bytes === entry.raw && (~crc >>> 0) === entry.crc);
      yield utf8.decode();
    } catch {
      throw new Error(badFile);
    } finally {
      await reader.cancel().catch(() => {});
    }
  }
  async function text(name) {
    let data = '';
    for await (const chunk of chunks(name, 8 * MB)) data += chunk;
    return data;
  }
  return { entries, chunks, text };
}

function unescapeXML(s) {
  const entities = { amp: '&', lt: '<', gt: '>', apos: "'", quot: '"' };
  return s.replace(/&(amp|lt|gt|apos|quot|#\d+|#x[\da-fA-F]+);/g, (_, key) =>
    entities[key] ?? String.fromCodePoint(Number(key.slice(1).replace(/^x/, '0x'))));
}

function attr(tag, name) {
  const match = tag?.match(new RegExp('\\s' + name + '=["\']([^"\']*)["\']'));
  return match && unescapeXML(match[1]);
}

function richText(body) {
  return Array.from(body.matchAll(/<t\b[^>]*>([^<]*)<\/t>/g), m => unescapeXML(m[1])).join('');
}

function cellValue(tag, body, strings) {
  const type = /\st=["']([^"']+)["']/.exec(tag)?.[1];
  if (type === 'inlineStr') return richText(body);
  const raw = /<v\b[^>]*>([^<]*)<\/v>/.exec(body)?.[1]?.trim();
  if (!raw || type === 'e' || type === 'b') return null;
  if (type === 's') return strings[Number(raw)];
  if (type === 'str' || type === 'd') return unescapeXML(raw);
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function day(value, offset, row) {
  const message = 'A' + row + '의 일자를 확인해 주세요.';
  if (typeof value === 'string') {
    const iso = value.trim().split('T')[0];
    check(/^\d{4}-\d\d-\d\d$/.test(iso) && Number.isFinite(Date.parse(iso)) &&
      new Date(iso).toISOString().slice(0, 10) === iso, message);
    return iso;
  }
  check(Number.isInteger(value) && value >= 61 && value < 2957000, message);
  return new Date((value - offset) * 86400000).toISOString().slice(0, 10);
}

// A row can straddle multiple stream chunks. Keep only the unfinished suffix.
async function* rows(chunks) {
  let tail = '', pause = Date.now();
  for await (const chunk of chunks) {
    const parts = (tail + chunk).split('</row>');
    tail = parts.pop();
    check(tail.length < 2 * MB);
    for (const part of parts) {
      const tag = /<row\b[^>]*[^/]>/.exec(part)?.[0];
      check(tag);
      yield [Number(attr(tag, 'r')), part];
    }
    if (Date.now() - pause > 60) {
      await new Promise(resolve => setTimeout(resolve, 0));
      pause = Date.now();
    }
  }
  check(tail.includes('</worksheet>'));
}

/**
 * expected maps Excel column letters to exact row-7 labels.
 * Returns {dates: string[], columns: Record<string, (number|null)[]>}.
 */
export async function readWorkbook(file, sheetName, expected) {
  const fields = Object.entries(expected);
  check(fields.length && fields.every(([key]) => /^[A-Z]{1,3}$/.test(key) && key !== 'A'),
    '읽을 지표 열을 확인해 주세요.');
  const archive = await openArchive(file);
  const book = await archive.text('xl/workbook.xml');
  const sheet = book.match(/<sheet\b[^>]*>/g)?.find(tag => attr(tag, 'name') === sheetName);
  const id = attr(sheet, 'r:id');
  check(id, sheetName + ' 시트가 없습니다. 선택한 파일을 확인해 주세요.');
  const rels = await archive.text('xl/_rels/workbook.xml.rels');
  const rel = rels.match(/<Relationship\b[^>]*>/g)?.find(tag => attr(tag, 'Id') === id);
  const target = attr(rel, 'Target');
  check(/^(?:\/xl\/)?worksheets\/[\w.-]+\.xml$/.test(target));
  const path = target.startsWith('/') ? target.slice(1) : 'xl/' + target;
  const offset = /\sdate1904=["'](?:1|true)["']/.test(book) ? 24107 : 25569;
  let strings = [];
  if (archive.entries.has('xl/sharedStrings.xml')) {
    const xml = await archive.text('xl/sharedStrings.xml');
    strings = Array.from(xml.matchAll(/<si\b[^>]*?\/>|<si\b[^>]*>([\s\S]*?)<\/si>/g),
      m => richText(m[1] || ''));
  }

  const dates = [];
  const columns = Object.fromEntries(fields.map(([key]) => [key, []]));
  const wanted = new Set(['A', ...Object.keys(columns)]);
  let hasLabels = false;
  for await (const [row, xml] of rows(archive.chunks(path, 256 * MB))) {
    if (row !== 7 && row < 10) continue;
    const values = {};
    const tags = /<c\b[^>]*?\sr=["']([A-Z]{1,3})(\d+)["'][^>]*>/g;
    let m;
    while ((m = tags.exec(xml))) {
      const key = m[1];
      if (!wanted.has(key) || m[0].endsWith('/>')) continue;
      const close = xml.indexOf('</c>', tags.lastIndex);
      check(close >= 0 && Number(m[2]) === row && !Object.hasOwn(values, key));
      values[key] = cellValue(m[0], xml.slice(tags.lastIndex, close), strings);
      tags.lastIndex = close + 4;
    }
    if (row === 7) {
      for (const [key, label] of fields) {
        check(String(values[key] ?? '').trim() === label.trim(),
          sheetName + ' 시트의 ' + key + '7 지표명이 다릅니다. 열 순서를 확인해 주세요.');
      }
      hasLabels = true;
      continue;
    }
    check(hasLabels, sheetName + ' 시트의 7행에 지표명이 필요합니다.');
    // Blank date cells include formatted rows beyond the range of observations.
    if (values.A == null || values.A === '') continue;
    const date = day(values.A, offset, row);
    check(!dates.length || date > dates.at(-1), 'A' + row + '부터 일자가 중복되거나 거꾸로 정렬되어 있습니다.');
    check(dates.length < 65536 && dates.length * fields.length < 10000000, '데이터 범위가 너무 큽니다.');
    dates.push(date);
    for (const [key] of fields) columns[key].push(Number.isFinite(values[key]) ? values[key] : null);
  }
  check(dates.length && Object.values(columns).some(col => col.some(Number.isFinite)),
    '10행 이후 일자와 저장된 지표값을 확인해 주세요. 수식은 엑셀에서 계산한 뒤 저장해야 합니다.');
  return { dates, columns };
}
