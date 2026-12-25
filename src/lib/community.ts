import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { steamAppId } from '@/lib/steam';
import type { RankedGame } from '@/lib/articles';
/** A game as pages use it; approval and store-lookup timestamps are server bookkeeping. */
export type Game = Omit<Database['public']['Tables']['games']['Row'], 'art_checked_at' | 'directory_approved_at' | 'genres_checked_at' | 'genres_source' | 'genres' | 'platforms' | 'source' | 'trending_pin' | 'cover_zoom' | 'cover_focus' | 'play_tags' | 'play_checked_at'> & { genres?: string[]; platforms?: string[]; source?: string | null; play_tags?: string[] | null };
/** How a game's card picture is zoomed: how far, and which horizontal point (0 to 100) stays in place; null focus means the center. */
export type CoverFit = { zoom: number; focus: number | null };
/** Per-game card zoom, keyed by game id. Only the games the team set one for, after checking that no text is cut. */
export const coverZoomsQuery = () => queryOptions({
  queryKey: ['community', 'cover-zoom'],
  staleTime: 60 * 60 * 1000,
  queryFn: async (): Promise<Record<string, CoverFit>> => {
    const { data, error } = await supabase.from('games').select('id, cover_zoom, cover_focus').not('cover_zoom', 'is', null).order('id').limit(1000);
    if (error) throw new Error(error.message);
    return Object.fromEntries((data ?? []).flatMap((row) => (row.cover_zoom === null ? [] : [[row.id, { zoom: Number(row.cover_zoom), focus: row.cover_focus }] as const])));
  },
});
/** This game's card zoom; undefined shows its picture as it is. */
export function useCoverZoom(gameId: string | null | undefined): CoverFit | undefined {
  const zooms = useQuery(coverZoomsQuery());
  return gameId ? zooms.data?.[gameId] : undefined;
}
export type GameLog = Database['public']['Tables']['game_logs']['Row'];
export const statusLabels: Record<string,string> = {played:'Played',want:'Want to play',playing:'Playing',completed:'Completed',dropped:'Dropped'};
export const usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/, 'Use 3–24 letters, numbers or underscores.');
export const logSchema = z.object({status:z.enum(['want','playing','completed','dropped','played']),rating:z.number().int().min(1).max(5).nullable(),review:z.string().max(5000),is_public:z.boolean().default(false),played_on:z.string().nullable()}).refine(v => !v.played_on || /^\d{4}-\d{2}-\d{2}$/.test(v.played_on),{message:'Choose a valid play date.'});
export const listSchema = z.object({title:z.string().trim().min(1).max(120),description:z.string().max(1000),game_ids:z.array(z.string().uuid()),is_public:z.boolean().default(false),show_steam_achievements:z.boolean().default(false)});
export function meta(title:string,description:string){return {meta:[{title:`${title} — gameode`},{name:'description',content:description},{property:'og:title',content:`${title} — gameode`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]};}
export function useViewer(){return useQuery({queryKey:['viewer'],queryFn:async()=>{const {data}=await supabase.auth.getUser();return data.user ?? null;}});}
export const gamesQuery=()=>queryOptions({queryKey:['community','games'],queryFn:async()=>{const {data,error}=await supabase.from('games').select('*').eq('active',true).not('directory_approved_at','is',null).order('release_year',{ascending:false,nullsFirst:false}).order('title').limit(100);if(error)throw Error(error.message);return data??[];}});
export const gameQuery=(slug:string)=>queryOptions({queryKey:['community','game',slug],queryFn:async()=>{const {data,error}=await supabase.from('games').select('*').eq('slug',slug).maybeSingle();if(error)throw Error(error.message);return data;}});
export const membersQuery=()=>queryOptions({queryKey:['community','members'],queryFn:async()=>{const {data,error}=await supabase.from('community_members').select('*').order('created_at',{ascending:false}).limit(50);if(error)throw Error(error.message);return data??[];}});
export const memberQuery=(username:string)=>queryOptions({queryKey:['community','member',username],queryFn:async()=>{const {data,error}=await supabase.from('community_members').select('*').eq('username',username).maybeSingle();if(error)throw Error(error.message);return data;}});
export const ownMemberQuery=(userId:string)=>queryOptions({queryKey:['community','own-member',userId],queryFn:async()=>{const {data,error}=await supabase.from('community_members').select('*').eq('user_id',userId).maybeSingle();if(error)throw Error(error.message);return data;}});
export const logsQuery=(filter:{userId?:string;gameId?:string;publicOnly?:boolean}={})=>queryOptions({queryKey:['community','logs',filter],queryFn:async()=>{let q=supabase.from('game_logs').select('*, games(slug,title,genre), community_members(username)').order('updated_at',{ascending:false}).order('id').limit(40);if(filter.userId)q=q.eq('user_id',filter.userId);if(filter.gameId)q=q.eq('game_id',filter.gameId);if(filter.publicOnly)q=q.eq('is_public',true).eq('hidden',false);const {data,error}=await q;if(error)throw Error(error.message);return data??[];}});
export const listsQuery=(userId?:string)=>queryOptions({queryKey:['community','lists',userId??'public'],queryFn:async()=>{
  // One member's lists are read in full, page by page: a profile shows every list its owner made. The site-wide view stays at the newest 40.
  const page=async(from:number,size:number)=>{let q=supabase.from('community_lists').select('*,community_members(username)').order('updated_at',{ascending:false}).order('id').range(from,from+size-1);q=userId?q.eq('user_id',userId):q.eq('is_public',true);const {data,error}=await q;if(error)throw Error(error.message);return data??[];};
  if(!userId)return page(0,40);
  const all=await page(0,200);
  let last=all.length;
  while(last===200){const more=await page(all.length,200);all.push(...more);last=more.length;}
  return all;
}});
export const followsQuery=(userId:string)=>queryOptions({queryKey:['community','follows',userId],queryFn:async()=>{const {data,error}=await supabase.from('member_follows').select('followed_id').eq('user_id',userId).limit(1000);if(error)throw Error(error.message);return data??[];}});
export const blocksQuery=(userId:string)=>queryOptions({queryKey:['community','blocks',userId],queryFn:async()=>{const {data,error}=await supabase.from('member_blocks').select('blocked_id').eq('user_id',userId).limit(1000);if(error)throw Error(error.message);return data??[];}});
export const gamesPageSize=60;
// Genres are matched in the database: a game counts for its own genre and for the genres of every published list it is on.
export type GameSort='az'|'newest'|'lists'|'rated';
export const gameSorts:{value:GameSort;label:string}[]=[{value:'lists',label:'On most lists'},{value:'rated',label:'Top rated'},{value:'newest',label:'Newest'},{value:'az',label:'A to Z'}];
/** Reads the sort choice from the URL; anything unknown falls back to the games on the most lists, so curated games lead the much larger classic catalog. */
export function gameSort(value:unknown):GameSort{return gameSorts.find(s=>s.value===value)?.value??'lists';}
// Filtering, sorting and paging all happen in the database (games_catalog), so every page is in order and only its own games are read.
// `family` is a platform section such as Nintendo; `console` one platform inside it. Search callers pass sort 'newest' so newer releases lead.
export type GamesFilter={q:string;genres:string[];all:boolean;page:number;sort?:GameSort;family?:string;console?:string};
/** How many pages a total fills; never less than one. */
export function gamePages(total:number):number{return Math.max(1,Math.ceil(total/gamesPageSize));}
/** The page actually shown for a requested page number: a whole number from 1 to the last page. */
export function shownGamePage(page:number,total:number):number{const wanted=Number.isFinite(page)?Math.max(1,Math.floor(page)):1;return Math.min(wanted,gamePages(total));}
export const gamesPageQuery=(filter:GamesFilter)=>queryOptions({queryKey:['community','games-page',{q:filter.q,genres:filter.genres,all:filter.all,page:filter.page,sort:filter.sort??'lists',family:filter.family??'',console:filter.console??''}],queryFn:async()=>{
  const read=async(limit:number,offset:number)=>{const {data,error}=await supabase.rpc('games_catalog',{_genres:filter.genres,_match_all:filter.all,_q:filter.q.trim(),_sort:filter.sort??'lists',_limit:limit,_offset:offset,...(filter.family?{_family:filter.family}:{}),...(filter.console?{_platform:filter.console}:{})});if(error)throw Error(error.message);return data??[];};
  const from=(shownGamePage(filter.page,Number.MAX_SAFE_INTEGER)-1)*gamesPageSize;
  const games=await read(gamesPageSize,from);
  if(games.length||from===0)return {games,total:games[0]?.total??0};
  // The total travels on each returned game, so a page past the end carries none: read it from the first game and show the last page instead.
  const total=(await read(1,0))[0]?.total??0;
  if(total===0)return {games,total};
  return {games:await read(gamesPageSize,(gamePages(total)-1)*gamesPageSize),total};
}});
export { toggleListGame } from '@/lib/list-games';
/** Appends every game that is not on the list yet, in order. */
export function addPicks<T extends {id:string}>(current:readonly T[],extra:readonly T[]):{picks:T[];added:number}{const picks=[...current];let added=0;for(const item of extra){if(picks.some(p=>p.id===item.id))continue;picks.push(item);added++;}return {picks,added};}
type EntryRef={title:string;store_url?:string};
export type EntryGame={id:string;title:string;slug:string;steam_app_id:number|null;genre:string;genres?:string[];play_tags?:string[]|null};
/** The catalog games behind a best-of list's entries, matched the way the catalog is built: Steam page first, then title. */
export const entryGamesQuery=(articleId:string,entries:readonly EntryRef[])=>queryOptions({queryKey:['community','entry-games',articleId],queryFn:async():Promise<EntryGame[]>=>{const apps=[...new Set(entries.flatMap(e=>{const id=steamAppId(e.store_url);return id===null?[]:[id];}))];const titles=[...new Set(entries.map(e=>e.title.trim()).filter(Boolean))];const base=()=>supabase.from('games').select('id,title,slug,steam_app_id,genre,genres,play_tags').eq('active',true).limit(1000);const [a,b]=await Promise.all([apps.length?base().in('steam_app_id',apps):null,titles.length?base().in('title',titles):null]);const error=a?.error??b?.error;if(error)throw Error(error.message);const rows=[...(a?.data??[]),...(b?.data??[])];return rows.filter((g,i)=>rows.findIndex(x=>x.id===g.id)===i);}});
export function entryGame(games:readonly EntryGame[],entry:EntryRef):EntryGame|null{const app=steamAppId(entry.store_url);const title=entry.title.trim().toLowerCase();return (app===null?undefined:games.find(g=>g.steam_app_id===app))??games.find(g=>g.title.trim().toLowerCase()===title)??null;}
export const genresQuery=()=>queryOptions({queryKey:['community','genres'],queryFn:async()=>{const {data,error}=await supabase.rpc('game_genres');if(error)throw Error(error.message);return (data??[]).map(r=>r.genre);}});
export const gameListsQuery=(gameId:string)=>queryOptions({queryKey:['community','game-lists',gameId],queryFn:async()=>{
  const {data,error}=await supabase.rpc('game_lists',{_game:gameId});
  if(error)throw Error(error.message);
  const lists=data??[];
  const articles: Pick<Database['public']['Tables']['articles']['Row'], 'id' | 'slug' | 'category' | 'genres' | 'entries'>[]=[];
  // Fetch just these cards' metadata in short batches, never their long reviews.
  for(const slugs of idBatches(lists.map(list=>list.slug))){
    const result=await supabase.from('articles').select('id,slug,category,genres,entries').eq('published',true).in('slug',slugs);
    if(result.error)throw Error(result.error.message);
    articles.push(...(result.data??[]));
  }
  return lists.map(list=>{
    const article=articles.find(row=>row.slug===list.slug);
    return {...list,article:article?{id:article.id,category:article.category,genres:article.genres,entries:article.entries as RankedGame[]}:null};
  });
}});
/** Where an account lands after signing in: invited writers go to their workspace, readers to their own page. */
export function accountHome(isWriter:boolean):'/dashboard'|'/me'{return isWriter?'/dashboard':'/me';}
/** Turns a sign-up name into a suggestion that fits the username rule; empty when nothing usable is left. */
export function suggestUsername(name:string){const clean=name.trim().toLowerCase().replace(/[^a-z0-9_]+/g,'_').replace(/^_+|_+$/g,'').slice(0,24);return clean.length>=3?clean:'';}
export const myFavoritesQuery=(userId:string)=>queryOptions({queryKey:['community','my-favorites',userId],queryFn:async()=>{
  const games:string[]=[];
  for(;;){const {data,error}=await supabase.from('favorite_games').select('game_id').eq('user_id',userId).order('game_id').range(games.length,games.length+999);if(error)throw Error(error.message);games.push(...(data??[]).map(r=>r.game_id));if(!data||data.length<1000)break;}
  const lists:string[]=[];
  for(;;){const {data,error}=await supabase.from('favorite_lists').select('article_id').eq('user_id',userId).order('article_id').range(lists.length,lists.length+999);if(error)throw Error(error.message);lists.push(...(data??[]).map(r=>r.article_id));if(!data||data.length<1000)break;}
  return {games,lists};
}});
export const favoritesQuery=(userId:string)=>queryOptions({queryKey:['community','favorites',userId],queryFn:async()=>{const [g,l]=await Promise.all([supabase.from('favorite_games').select('created_at, games(*)').eq('user_id',userId).order('created_at',{ascending:false}).order('game_id').limit(60),supabase.from('favorite_lists').select('created_at, articles(slug,title,dek,category)').eq('user_id',userId).order('created_at',{ascending:false}).order('article_id').limit(60)]);const error=g.error??l.error;if(error)throw Error(error.message);return {games:(g.data??[]).flatMap(r=>r.games&&r.games.active?[r.games]:[]),lists:(l.data??[]).flatMap(r=>r.articles?[r.articles]:[])};}});
export const gamesByIdsQuery=(ids:string[])=>queryOptions({queryKey:['community','games-by-id',[...ids].sort()],queryFn:async()=>{const rows:Game[]=[];/* Batches of 100: hundreds of ids in one request make an address too long to be accepted. */for(const batch of idBatches(ids)){const {data,error}=await supabase.from('games').select('*').in('id',batch).order('id').limit(1000);if(error)throw Error(error.message);rows.push(...(data??[]));}return rows;}});
/** Unique ids split into groups small enough for one request address. */
export function idBatches(ids:readonly string[],size=100):string[][]{const unique=[...new Set(ids)];const out:string[][]=[];for(let i=0;i<unique.length;i+=size)out.push(unique.slice(i,i+size));return out;}
