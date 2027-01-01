/* 站点全局配置：改这里即可换名字、标语、导航与分页大小 */
export const site = {
  title: '淡墨留痕',
  tagline: '落笔成文，留一点痕',
  subTagline: '写下来，便是存在的证据。',
  description: '淡墨留痕，一方安静的文字自留地。写下来，便是存在的证据。',
  keywords: ['淡墨留痕', '散文', '随笔', '文章', '博客', '写作'],

  /* 作者信息（页脚、关于页、RSS 使用） */
  author: {
    name: '淡墨',
    handle: 'YangZ813',
    github: 'https://github.com/YangZ813',
  },

  /* 站点对外地址：用户主页仓库 YangZ813.github.io 对应根域名 */
  url: 'https://yangz813.github.io',
  repo: 'https://github.com/YangZ813/YangZ813.github.io',

  lang: 'zh-CN',
  since: 2027,

  /* 每页文章数 */
  pageSize: 6,

  /* 顶部导航 */
  nav: [
    { label: '首页', href: '/', key: 'home' },
    { label: '归档', href: '/archive/', key: 'archive' },
    { label: '标签', href: '/tags/', key: 'tags' },
    { label: '搜索', href: '/search/', key: 'search' },
    { label: '关于', href: '/about/', key: 'about' },
  ],

  /* 页脚导航 */
  footerNav: [
    { label: '归档', href: '/archive/' },
    { label: '标签', href: '/tags/' },
    { label: '搜索', href: '/search/' },
    { label: '关于', href: '/about/' },
    { label: '订阅 RSS', href: '/feed.xml' },
    { label: 'GitHub', href: 'https://github.com/YangZ813/YangZ813.github.io', external: true },
  ],
};
