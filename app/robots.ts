import type {MetadataRoute} from 'next';
import {site} from '@/data/site';
export const dynamic='force-static';
// The existing public policy allowed all crawlers. No authentication or WAF changes.
// Keep this shared list in every group if protected paths are added; wildcard rules are not inherited.
// Query strings only produce internal search/filter/pagination views (?q=, ?page=, ?category=) or
// tracking links, never a page of their own. They duplicate the canonical pages, so they stay out of
// the index: this list blocks the crawl and proxy.ts adds X-Robots-Tag noindex for anything still fetched.
const restrictedPaths:string[]=['/*?q=','/*&q=','/*?page=','/*&page=','/*?category=','/*&category='];
export default function robots():MetadataRoute.Robots {
 return {rules:['*','OAI-SearchBot','Claude-SearchBot','PerplexityBot','GPTBot','ClaudeBot','Google-Extended'].map(userAgent=>({userAgent,allow:'/',...(restrictedPaths.length?{disallow:restrictedPaths}:{})})),sitemap:site.url+'/sitemap.xml'};
}
