import {createFileRoute} from '@tanstack/react-router';
import {useSuspenseQuery} from '@tanstack/react-query';
import {publishedArticlesQuery} from '@/lib/articles';
import {meta} from '@/lib/community';
import {PageHeading,Empty} from '@/components/Community';
import {ArticleCard} from '@/components/ArticleCard';
export const Route=createFileRoute('/editorial')({staticData:{sitemap:true},head:()=>meta('Best-of game lists','Best-of game lists and rankings by the gameode team. Rate every pick as you read.'),loader:({context})=>context.queryClient.ensureQueryData(publishedArticlesQuery()),component:Editorial,errorComponent:()=> <Empty title="Could not load editorial picks"/>,notFoundComponent:()=> <Empty title="Page not found"/>});
function Editorial(){const {data:articles}=useSuspenseQuery(publishedArticlesQuery());return <div className="mx-auto max-w-6xl px-6 py-12"><PageHeading eyebrow="From our team" title="Best-of lists" description="Lists of games. Ranked by gamers. Our team's recommendations for your next adventure."/><div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">{articles.map(article=><ArticleCard key={article.id} article={article}/>)}</div></div>;}
