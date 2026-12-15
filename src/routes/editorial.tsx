import {createFileRoute} from '@tanstack/react-router';
import {useSuspenseQuery} from '@tanstack/react-query';
import {publishedArticlesQuery} from '@/lib/articles';
import {meta} from '@/lib/community';
import {PageHeading,Empty} from '@/components/Community';
import {ArticleCard} from '@/components/ArticleCard';
export const Route=createFileRoute('/editorial')({staticData:{sitemap:true},head:()=>meta('Editorial picks','Lists of games, ranked by the shouldiplay editorial team.'),loader:({context})=>context.queryClient.ensureQueryData(publishedArticlesQuery()),component:Editorial,errorComponent:()=> <Empty title="Could not load editorial picks"/>,notFoundComponent:()=> <Empty title="Page not found"/>});
function Editorial(){const {data:articles}=useSuspenseQuery(publishedArticlesQuery());return <div className="mx-auto max-w-6xl px-6 py-12"><PageHeading eyebrow="From our team" title="The editorial picks" description="Lists of games. Ranked by gamers. Our team's recommendations for your next adventure."/><div className="grid gap-7 md:grid-cols-3">{articles.map(article=><ArticleCard key={article.id} article={article}/>)}</div></div>;}
