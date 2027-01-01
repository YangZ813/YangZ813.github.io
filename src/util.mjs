/* 通用文本 / 日期 / 转义工具 */

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeAttr(value) {
  return escapeHtml(value).replace(/\n/g, ' ');
}

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function pad2(n) {
  return String(n).padStart(2, '0');
}

/* 'YYYY-MM-DD' -> { year, month, day } */
export function dateParts(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
  if (!m) return { year: 1970, month: 1, day: 1 };
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

/* 2027-01-01 -> 2027 年 1 月 1 日 */
export function formatDateCN(iso) {
  const { year, month, day } = dateParts(iso);
  return `${year} 年 ${month} 月 ${day} 日`;
}

/* 2027-01-01 -> 2027.01.01 */
export function formatDateDot(iso) {
  const { year, month, day } = dateParts(iso);
  return `${year}.${pad2(month)}.${pad2(day)}`;
}

/* 2027-01-01 -> 01 / 2027 · 01 （首页列表左侧日期） */
export function formatDateParts(iso) {
  const { year, month, day } = dateParts(iso);
  return { day: pad2(day), yearMonth: `${year} · ${pad2(month)}` };
}

/* "2027-01-01" -> "01.01" （归档列表） */
export function formatMonthDay(iso) {
  const { month, day } = dateParts(iso);
  return `${pad2(month)}.${pad2(day)}`;
}

/* RFC 822 格式，RSS 用 */
export function toRfc822(iso) {
  const { year, month, day } = dateParts(iso);
  const d = new Date(Date.UTC(year, month - 1, day, 8, 0, 0));
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[d.getUTCDay()]}, ${pad2(day)} ${months[month - 1]} ${year} 08:00:00 +0800`;
}

const CJK_RE = /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF\u3000-\u303F]/;

export function isCJK(ch) {
  return CJK_RE.test(ch || '');
}

/* 统计中文字数：汉字逐字计，连续英文/数字算一个词 */
export function countWords(text) {
  const cjk = (text.match(/[\u3400-\u9FFF\uF900-\uFAFF]/g) || []).length;
  const latin = (text.replace(/[\u3400-\u9FFF\uF900-\uFAFF]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
  return cjk + latin;
}

/* 预计阅读时长（分钟）：中文约 400 字/分钟 */
export function readingMinutes(text) {
  return Math.max(1, Math.round(countWords(text) / 400));
}

/* 去掉 Markdown 语法，保留可读纯文本（用于摘要 / 搜索索引） */
export function stripMarkdown(md) {
  return String(md ?? '')
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```[^\n]*\n?/g, ''))
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s{0,3}[-*+]\s+(\[[ xX]\]\s+)?/gm, '')
    .replace(/^\s{0,3}\d{1,9}[.)]\s+/gm, '')
    .replace(/^\s*([-*_])(\s*\1){2,}\s*$/gm, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/==(.*?)==/g, '$1')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* 取摘要：优先 front matter summary，否则截取正文开头 */
export function makeExcerpt(summary, body, max = 96) {
  const source = (summary && summary.trim()) || stripMarkdown(body);
  const clean = source.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max).replace(/[，、,;；\s]+$/, '') + '…';
}

export const SITE_TZ = 'Asia/Shanghai';
