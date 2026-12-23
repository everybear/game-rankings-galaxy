/** Adds a game to a personal list, or takes it off when it is already there. Personal lists have no game limit. */
export function toggleListGame(ids:readonly string[],gameId:string):{ids:string[];added:boolean}{if(ids.includes(gameId))return {ids:ids.filter(id=>id!==gameId),added:false};return {ids:[...ids,gameId],added:true};}
