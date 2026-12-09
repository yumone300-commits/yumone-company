import {NextResponse,type NextRequest} from 'next/server';
import {SITE_URL} from '@/lib/site';
// No page on this site is served by a query string on purpose: ?q=/?page=/?category= build internal
// search, filter and pagination views, and the rest are tracking links. Every such address is a
// duplicate of a canonical page (see lib/seo.tsx), so they are kept out of search indexes.
// robots.ts blocks their crawl; this header covers the addresses a crawler still requests.
export function proxy(request:NextRequest){
 if(process.env.CANONICAL_REDIRECT_ENABLED==='true'){
  const canonical=new URL(SITE_URL),host=request.nextUrl.hostname;
  if(host!==canonical.hostname&&(host==='yumone.co.kr'||host.endsWith('.vercel.app'))){const url=request.nextUrl.clone();url.protocol=canonical.protocol;url.host=canonical.host;return NextResponse.redirect(url,308);}
 }
 const response=NextResponse.next();
 if(request.nextUrl.search.length>1)response.headers.set('X-Robots-Tag','noindex, follow');
 return response;
}
export const config={matcher:['/((?!api|_next|favicon).*)']};
