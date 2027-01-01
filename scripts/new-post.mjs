/*
 * 新建文章脚手架
 *   npm run new -- "文章标题" [--tags 随笔,岁时] [--slug english-name] [--date 2027-01-02] [--draft]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const POSTS = path.join(ROOT, 'posts');

const argv = process.argv.slice(2);
const flags = {};
const positional = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) {
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) {
      flags[key] = next;
      i++;
    } else {
      flags[key] = true;
    }
  } else {
    positional.push(a);
  }
}

const title = (positional.join(' ') || '').trim();
if (!title) {
  console.log(`
用法：npm run new -- "文章标题" [选项]

选项：
  --tags 随笔,岁时     标签，逗号分隔
  --slug english-name 链接名（英文字母、数字、连字符）；不填则自动从标题生成
  --date 2027-01-02   发布日期，默认今天
  --draft             标记为草稿（仅本地预览可见）

示例：
  npm run new -- "巷口的桂花香" --tags 随笔,岁时 --slug guihua
`);
  process.exit(0);
}

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const date = typeof flags.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(flags.date) ? flags.date : today();
const tags = typeof flags.tags === 'string'
  ? flags.tags.split(/[,，]/).map((s) => s.trim()).filter(Boolean)
  : [];

function toSlug(text) {
  const ascii = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii || 'article';
}

let slug = typeof flags.slug === 'string' && flags.slug.trim() ? flags.slug.trim() : toSlug(title);
slug = slug.replace(/[^a-zA-Z0-9-_]+/g, '-').replace(/^-+|-+$/g, '') || 'article';

fs.mkdirSync(POSTS, { recursive: true });
let file = path.join(POSTS, `${date}-${slug}.md`);
let n = 2;
while (fs.existsSync(file)) {
  file = path.join(POSTS, `${date}-${slug}-${n}.md`);
  n++;
}

const fm = [
  '---',
  `title: ${title}`,
  `date: ${date}`,
  `tags: [${tags.join(', ')}]`,
  'summary: ""',
  ...(flags.draft ? ['draft: true'] : []),
  '---',
  '',
  '在这里开始写作。',
  '',
].join('\n');

fs.writeFileSync(file, fm, 'utf8');

const rel = path.relative(ROOT, file).replace(/\\/g, '/');
console.log(`\n  已创建 ${rel}\n`);
console.log('  接下来：');
console.log('    1. 编辑该文件，补全 summary 与正文');
console.log('    2. 运行 npm run dev 在本地预览（http://localhost:4173）');
console.log('    3. 推送后 GitHub Actions 会自动构建并发布\n');
