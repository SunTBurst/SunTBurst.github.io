import type { PostItem } from './postsFetcher';
import type { PortalIndexEntry } from '../types/portal';

const illustrations = new Map([
  ['tingyi-whisperlivekit-desktop', 'desk'],
  ['wechat-assist-vibe-coding', 'site'],
  ['wechat-assist-open-source', 'chat'],
  ['wechat-assist-setup-guide', 'coding'],
  ['hello-world', 'cliff'],
]);

export const spotlight = 'wechat-assist-vibe-coding';
export const journalSubtitle = '写在新能源工程一线的项目手记与技术随笔';
export const journalTopics = [
  { title: '商务与沟通', icon: 'MessageSquareText', tags: ['微信助手', '商务', '沟通', '合同管理'] },
  { title: '独立开发', icon: 'CodeXml', tags: ['开源', '独立开发'] },
  { title: '知识管理', icon: 'BookOpenText', tags: ['知识管理'] },
];
export function topicsFor(entry: PortalIndexEntry) {
  return journalTopics.filter(t => t.tags.some(tag => entry.topics.includes(tag))).map(t => t.title);
}

export function breezeCover(post: Pick<PostItem, 'slug'|'img'>): string {
  const chosen = illustrations.get(post.slug);
  if (chosen) return '/images/breeze/' + chosen + '.webp';
  // Only load local illustrations or media already published through the CMS.
  if (/^\/(images|media)\//.test(post.img) && post.img !== '/images/avatar.svg' && !post.img.includes('\\')) return post.img;
  const options = ['grid', 'desk', 'cliff', 'site', 'chat', 'coding'];
  const seed = Array.from(post.slug).reduce((n, char) => (n * 31 + char.charCodeAt(0)) >>> 0, 0);
  return '/images/breeze/' + options[seed % options.length] + '.webp';
}
