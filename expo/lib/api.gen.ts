// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AcceptFriendInput {
  userId: string;
}
export interface AcceptFriendOutput {
  ok: true | "__unknown__";
}
/** Accepts a friend request that gamer sent to the member. */
export function acceptFriend(input: AcceptFriendInput): Promise<AcceptFriendOutput> {
  const { userId, ...rest } = input;
  return api.patch<AcceptFriendOutput>(`/api/public/friends/${encodeURIComponent(String(userId))}`, rest).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as AcceptFriendOutput);
}

export interface AddCommentInput {
  listId?: string;
  logId?: string;
  body: string;
}
export interface AddCommentOutput {
  id: string;
  userId: string;
  username: string;
  body: string;
  createdAt: string;
  mine: boolean;
  canDelete: boolean;
}
/** Adds a comment under a shared list or rating; only its owner and their accepted friends may (403 otherwise). */
export function addComment(input: AddCommentInput): Promise<AddCommentOutput> {
  return api.post<AddCommentOutput>(`/api/public/comments`, input);
}

export interface BlockMemberInput {
  userId: string;
}
export interface BlockMemberOutput {
  ok: true | "__unknown__";
}
/** Blocks a gamer: their profile, lists, ratings and comments are hidden from the member, and any friendship ends. */
export function blockMember(input: BlockMemberInput): Promise<BlockMemberOutput> {
  const { userId, ...rest } = input;
  return api.put<BlockMemberOutput>(`/api/public/blocks/${encodeURIComponent(String(userId))}`, rest).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as BlockMemberOutput);
}

export interface CloseSuggestionNoticeInput {
  id: string;
}
export interface CloseSuggestionNoticeOutput {
  ok: true | "__unknown__";
}
/** Marks the member's own approved-suggestion notice as seen, so it is not shown again. */
export function closeSuggestionNotice(input: CloseSuggestionNoticeInput): Promise<CloseSuggestionNoticeOutput> {
  const { id, ...rest } = input;
  return api.delete<CloseSuggestionNoticeOutput>(`/api/public/me/suggestion-notices/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as CloseSuggestionNoticeOutput);
}

export interface CreateMyListInput {
  title: string;
  gameId?: string;
}
export interface CreateMyListOutput {
  id: string;
  title: string;
  isPublic: boolean;
  gameCount: number;
  covers: string[];
}
/** Starts a private game list for the member, optionally with a first game. */
export function createMyList(input: CreateMyListInput): Promise<CreateMyListOutput> {
  return api.post<CreateMyListOutput>(`/api/public/me/lists`, input);
}

export interface DeleteCommentInput {
  id: string;
}
export interface DeleteCommentOutput {
  ok: true | "__unknown__";
}
/** Deletes the caller's own comment, or one under the caller's own list or rating. */
export function deleteComment(input: DeleteCommentInput): Promise<DeleteCommentOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteCommentOutput>(`/api/public/comments/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as DeleteCommentOutput);
}

export interface DeleteMyAccountOutput {
  ok: true | "__unknown__";
}
/** Deletes the caller's own account and everything saved with it. */
export function deleteMyAccount(): Promise<DeleteMyAccountOutput> {
  return api.delete<DeleteMyAccountOutput>(`/api/public/me`).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as DeleteMyAccountOutput);
}

export interface DeleteMyListInput {
  id: string;
}
export interface DeleteMyListOutput {
  ok: true | "__unknown__";
}
/** Deletes one of the member's own game lists. */
export function deleteMyList(input: DeleteMyListInput): Promise<DeleteMyListOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteMyListOutput>(`/api/public/me/lists/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as DeleteMyListOutput);
}

export interface FindMembersInput {
  q: string;
}
export interface FindMembersOutput {
  members: {
    userId: string;
    username: string;
  }[];
}
/** Gamers whose username contains the typed text; two characters at least. */
export function findMembers(input: FindMembersInput): Promise<FindMembersOutput> {
  return api.get<FindMembersOutput>(`/api/public/members` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetBestOfListInput {
  slug: string;
}
export interface GetBestOfListOutput {
  id: string;
  slug: string;
  title: string;
  dek: string;
  category: string;
  byline: string;
  webUrl: string;
  entries: {
    rank: number;
    title: string;
    platforms: string;
    blurb: string;
    image: string | null;
    storeUrl: string | null;
    storeLabel: string | null;
    affiliate: boolean;
    gameId: string | null;
    gameSlug: string | null;
    score?: {
      average: number;
      votes: number;
    } | null;
    myRating?: number | null;
  }[];
  listScore?: {
    average: number;
    votes: number;
  } | null;
  myListRating?: number | null;
}
/** One published best-of list with its games in readers' order. */
export function getBestOfList(input: GetBestOfListInput): Promise<GetBestOfListOutput> {
  const { slug, ...rest } = input;
  return api.get<GetBestOfListOutput>(`/api/public/lists/${encodeURIComponent(String(slug))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetFriendStreamOutput {
  items: {
    key: string;
    kind: "list" | "rating" | "favorite" | "achievement" | "__unknown__";
    at: string;
    userId: string;
    username: string;
    refId: string;
    title: string;
    gameSlug: string | null;
    rating: number | null;
    body: string;
    gameCount: number | null;
    commentCount: number;
  }[];
}
/** The newest things the member's accepted friends share: lists, ratings, favorite games and achievements. */
export function getFriendStream(): Promise<GetFriendStreamOutput> {
  return api.get<GetFriendStreamOutput>(`/api/public/friend-stream`).then((data) => _knownEnums(data, {"props":{"items":{"items":{"props":{"kind":{"enum":["list","rating","favorite","achievement"]}}}}}}) as GetFriendStreamOutput);
}

export interface GetGameInput {
  slug: string;
}
export interface GetGameOutput {
  game: {
    id: string;
    slug: string;
    title: string;
    genres: string[];
    releaseYear: number | null;
    summary: string;
    cover: string | null;
    wide: string | null;
    storeUrl: string | null;
    storeLabel: string | null;
    affiliate: boolean;
    platforms: string[];
  };
  webUrl: string;
  lists: {
    slug: string;
    title: string;
    category: string;
  }[];
  score: {
    average: number | null;
    ratings: number;
  };
  myRating?: {
    rating: number;
    comment: string;
    isPublic: boolean;
    hidden: boolean;
  } | null;
}
/** One game with the best-of lists it is on and its shared community score. */
export function getGame(input: GetGameInput): Promise<GetGameOutput> {
  const { slug, ...rest } = input;
  return api.get<GetGameOutput>(`/api/public/games/${encodeURIComponent(String(slug))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetGamePicksInput {
  limit?: number;
}
export interface GetGamePicksOutput {
  personal: boolean;
  heading: string;
  reason: string;
  games: {
    id: string;
    slug: string;
    title: string;
    genres: string[];
    releaseYear: number | null;
    summary: string;
    cover: string | null;
    wide: string | null;
    storeUrl: string | null;
    storeLabel: string | null;
    affiliate: boolean;
    platforms: string[];
  }[];
}
/** Game picks: from the genres of the member's favorites, else what the community rates and saves. */
export function getGamePicks(input: GetGamePicksInput = {}): Promise<GetGamePicksOutput> {
  return api.get<GetGamePicksOutput>(`/api/public/picks` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetMeOutput {
  username: string | null;
  bio: string;
  favoriteGames: {
    id: string;
    slug: string;
    title: string;
    genres: string[];
    releaseYear: number | null;
    summary: string;
    cover: string | null;
    wide: string | null;
    storeUrl: string | null;
    storeLabel: string | null;
    affiliate: boolean;
    platforms: string[];
  }[];
  favoriteLists: {
    id: string;
    slug: string;
    title: string;
    category: string;
  }[];
  lists: {
    id: string;
    title: string;
    isPublic: boolean;
    gameCount: number;
    covers: string[];
  }[];
  suggestionNotices: {
    id: string;
    gameTitle: string;
    listTitle: string;
    listSlug: string;
  }[];
  friendRequests: number;
  achievements: {
    id: string;
    kicker: string;
    title: string;
    message: string;
    earnedAt: string;
  }[];
}
/** The signed-in member's profile, newest favorites and own game lists. */
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`);
}

export interface GetMemberInput {
  username: string;
}
export interface GetMemberOutput {
  userId: string;
  username: string;
  bio: string;
  isMe: boolean;
  friendState: "none" | "sent" | "received" | "friends" | "__unknown__";
  lists: {
    id: string;
    title: string;
    gameCount: number;
    covers: string[];
  }[];
  ratings: {
    id: string;
    gameTitle: string;
    gameSlug: string;
    rating: number;
    review: string;
    at: string;
  }[];
}
/** A gamer's shared profile: their shared game lists and shared ratings, and where the caller stands with them. */
export function getMember(input: GetMemberInput): Promise<GetMemberOutput> {
  const { username, ...rest } = input;
  return api.get<GetMemberOutput>(`/api/public/members/${encodeURIComponent(String(username))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"friendState":{"enum":["none","sent","received","friends"]}}}) as GetMemberOutput);
}

export interface GetMemberListInput {
  id: string;
  offset?: number;
  limit?: number;
}
export interface GetMemberListOutput {
  id: string;
  title: string;
  description: string;
  userId: string;
  username: string;
  isMine: boolean;
  gameCount: number;
  games: {
    id: string;
    slug: string;
    title: string;
    genres: string[];
    releaseYear: number | null;
    summary: string;
    cover: string | null;
    wide: string | null;
    storeUrl: string | null;
    storeLabel: string | null;
    affiliate: boolean;
    platforms: string[];
  }[];
  nextOffset: number | null;
}
/** A game list a gamer shares on their profile, with a page of its games in list order. */
export function getMemberList(input: GetMemberListInput): Promise<GetMemberListOutput> {
  const { id, ...rest } = input;
  return api.get<GetMemberListOutput>(`/api/public/member-lists/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetMyListInput {
  id: string;
  offset?: number;
  limit?: number;
}
export interface GetMyListOutput {
  id: string;
  title: string;
  isPublic: boolean;
  gameCount: number;
  description: string;
  games: {
    id: string;
    slug: string;
    title: string;
    genres: string[];
    releaseYear: number | null;
    summary: string;
    cover: string | null;
    wide: string | null;
    storeUrl: string | null;
    storeLabel: string | null;
    affiliate: boolean;
    platforms: string[];
  }[];
  nextOffset: number | null;
}
/** One of the member's own game lists, with a page of its games in list order. */
export function getMyList(input: GetMyListInput): Promise<GetMyListOutput> {
  const { id, ...rest } = input;
  return api.get<GetMyListOutput>(`/api/public/me/lists/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetSiteLinksOutput {
  siteUrl: string;
  privacyUrl: string;
  resetPasswordUrl: string;
  accountUrl: string;
}
/** Website addresses the app opens in a browser. */
export function getSiteLinks(): Promise<GetSiteLinksOutput> {
  return api.get<GetSiteLinksOutput>(`/api/public/links`);
}

export interface ListBestOfListsInput {
  q?: string;
  offset?: number;
  limit?: number;
}
export interface ListBestOfListsOutput {
  lists: {
    id: string;
    slug: string;
    title: string;
    dek: string;
    category: string;
    byline: string;
    image: string | null;
    gameCount: number;
  }[];
  nextOffset: number | null;
}
/** Published best-of lists, newest first, optionally searched by title, genre or description. */
export function listBestOfLists(input: ListBestOfListsInput = {}): Promise<ListBestOfListsOutput> {
  return api.get<ListBestOfListsOutput>(`/api/public/lists` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListChristmasListsOutput {
  heading: string;
  lists: {
    id: string;
    slug: string;
    title: string;
    dek: string;
    category: string;
    byline: string;
    image: string | null;
    gameCount: number;
  }[];
}
/** The weird Christmas lists pinned to their own row in December, newest first. The phone decides by its own calendar whether to show them. */
export function listChristmasLists(): Promise<ListChristmasListsOutput> {
  return api.get<ListChristmasListsOutput>(`/api/public/christmas-lists`);
}

export interface ListCommentsInput {
  listId?: string;
  logId?: string;
}
export interface ListCommentsOutput {
  comments: {
    id: string;
    userId: string;
    username: string;
    body: string;
    createdAt: string;
    mine: boolean;
    canDelete: boolean;
  }[];
  canComment: boolean;
  hasUsername: boolean;
}
/** Comments under a shared game list or a shared rating, oldest first, and whether the caller may add one. */
export function listComments(input: ListCommentsInput = {}): Promise<ListCommentsOutput> {
  return api.get<ListCommentsOutput>(`/api/public/comments` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListCoverZoomsOutput {
  games: {
    id: string;
    zoom: number;
    focus: number | null;
  }[];
}
/** The games whose tall card zooms in on the title, as on the website: how far, and the horizontal point it zooms toward. */
export function listCoverZooms(): Promise<ListCoverZoomsOutput> {
  return api.get<ListCoverZoomsOutput>(`/api/public/cover-zooms`);
}

export interface ListFriendsOutput {
  requests: {
    userId: string;
    username: string;
  }[];
  friends: {
    userId: string;
    username: string;
  }[];
  sent: {
    userId: string;
    username: string;
  }[];
  blocked: {
    userId: string;
    username: string;
  }[];
}
/** The member's friend requests, friends, sent requests and blocked gamers. */
export function listFriends(): Promise<ListFriendsOutput> {
  return api.get<ListFriendsOutput>(`/api/public/friends`);
}

export interface ListGamePlatformsOutput {
  sections: {
    name: string;
    games: number;
    platforms: {
      name: string;
      games: number;
    }[];
  }[];
}
/** The game directory's platform sections (PC, PlayStation, Nintendo and so on) with how many games each holds. */
export function listGamePlatforms(): Promise<ListGamePlatformsOutput> {
  return api.get<ListGamePlatformsOutput>(`/api/public/platforms`);
}

export interface ListGamesInput {
  q?: string;
  sort?: "az" | "newest" | "lists" | "rated";
  platform?: string;
  offset?: number;
  limit?: number;
}
export interface ListGamesOutput {
  games: {
    id: string;
    slug: string;
    title: string;
    genres: string[];
    releaseYear: number | null;
    summary: string;
    cover: string | null;
    wide: string | null;
    storeUrl: string | null;
    storeLabel: string | null;
    affiliate: boolean;
    platforms: string[];
  }[];
  nextOffset: number | null;
}
/** The approved game directory, searched by title, filtered by platform section and sorted in the database. */
export function listGames(input: ListGamesInput = {}): Promise<ListGamesOutput> {
  return api.get<ListGamesOutput>(`/api/public/games` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListMyFavoriteIdsOutput {
  games: string[];
  lists: string[];
}
/** Ids of every game and best-of list the member has hearted. */
export function listMyFavoriteIds(): Promise<ListMyFavoriteIdsOutput> {
  return api.get<ListMyFavoriteIdsOutput>(`/api/public/me/favorites`);
}

export interface ListWishlistIdeasInput {
  limit?: number;
}
export interface ListWishlistIdeasOutput {
  games: {
    id: string;
    slug: string;
    title: string;
    genres: string[];
    releaseYear: number | null;
    summary: string;
    cover: string | null;
    wide: string | null;
    storeUrl: string | null;
    storeLabel: string | null;
    affiliate: boolean;
    platforms: string[];
  }[];
}
/** Games to tick onto a Christmas wishlist: what is trending, topped up with the games on the most lists. */
export function listWishlistIdeas(input: ListWishlistIdeasInput = {}): Promise<ListWishlistIdeasOutput> {
  return api.get<ListWishlistIdeasOutput>(`/api/public/wishlist-ideas` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface RateListInput {
  listId: string;
  rating: number;
}
export interface RateListOutput {
  rating: number;
  score: {
    average: number;
    votes: number;
  } | null;
}
/** Saves the member's 1 to 5 stars for a whole published best-of list; rating again changes it. */
export function rateList(input: RateListInput): Promise<RateListOutput> {
  return api.put<RateListOutput>(`/api/public/me/list-ratings`, input);
}

export interface RateListGameInput {
  listId: string;
  entryTitle: string;
  rating: number;
}
export interface RateListGameOutput {
  rating: number;
}
/** Saves the member's 1 to 5 stars for one game on a published best-of list; rating again changes it. */
export function rateListGame(input: RateListGameInput): Promise<RateListGameOutput> {
  return api.post<RateListGameOutput>(`/api/public/me/list-ratings`, input);
}

export interface RecordSantaHitOutput {
  earned: {
    kicker: string;
    title: string;
    message: string;
  } | null;
}
/** Saves one Santa hit for the member. The database picks the next Santa achievement, each once; the answer carries its words, or nothing when no new one was earned. */
export function recordSantaHit(): Promise<RecordSantaHitOutput> {
  return api.put<RecordSantaHitOutput>(`/api/public/me/santa`);
}

export interface RemoveFriendInput {
  userId: string;
}
export interface RemoveFriendOutput {
  ok: true | "__unknown__";
}
/** Declines or cancels a friend request, or ends a friendship, whoever started it. */
export function removeFriend(input: RemoveFriendInput): Promise<RemoveFriendOutput> {
  const { userId, ...rest } = input;
  return api.delete<RemoveFriendOutput>(`/api/public/friends/${encodeURIComponent(String(userId))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as RemoveFriendOutput);
}

export interface RemoveMyGameRatingInput {
  gameId: string;
}
export interface RemoveMyGameRatingOutput {
  removed: boolean;
}
/** Removes the member's rating and comment for a game. */
export function removeMyGameRating(input: RemoveMyGameRatingInput): Promise<RemoveMyGameRatingOutput> {
  const { gameId, ...rest } = input;
  return api.delete<RemoveMyGameRatingOutput>(`/api/public/me/game-ratings/${encodeURIComponent(String(gameId))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ReportCommentInput {
  id: string;
  reason: string;
}
export interface ReportCommentOutput {
  ok: true | "__unknown__";
}
/** Reports someone else's comment to the editors; reporting the same comment twice changes nothing. */
export function reportComment(input: ReportCommentInput): Promise<ReportCommentOutput> {
  const { id, ...rest } = input;
  return api.post<ReportCommentOutput>(`/api/public/comments/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as ReportCommentOutput);
}

export interface RequestFriendInput {
  userId: string;
}
export interface RequestFriendOutput {
  friends: boolean;
}
/** Sends a friend request; when that gamer already asked the member, it accepts theirs instead. */
export function requestFriend(input: RequestFriendInput): Promise<RequestFriendOutput> {
  return api.post<RequestFriendOutput>(`/api/public/friends`, input);
}

export interface SaveMyGameRatingInput {
  gameId: string;
  rating: number;
  comment?: string;
  isPublic?: boolean;
}
export interface SaveMyGameRatingOutput {
  rating: number;
  comment: string;
  isPublic: boolean;
}
/** Saves the member's one rating of a game: 1 to 5 stars, an optional comment, private unless shared. */
export function saveMyGameRating(input: SaveMyGameRatingInput): Promise<SaveMyGameRatingOutput> {
  const { gameId, ...rest } = input;
  return api.put<SaveMyGameRatingOutput>(`/api/public/me/game-ratings/${encodeURIComponent(String(gameId))}`, rest);
}

export interface SaveMyProfileInput {
  username: string;
}
export interface SaveMyProfileOutput {
  username: string;
}
/** Saves the member's gamer username; a taken username answers 409. */
export function saveMyProfile(input: SaveMyProfileInput): Promise<SaveMyProfileOutput> {
  return api.put<SaveMyProfileOutput>(`/api/public/me/profile`, input);
}

export interface SetFavoriteInput {
  kind: "game" | "list";
  id: string;
  on: boolean;
}
export interface SetFavoriteOutput {
  on: boolean;
}
/** Hearts or un-hearts a game or a best-of list for the member. */
export function setFavorite(input: SetFavoriteInput): Promise<SetFavoriteOutput> {
  return api.put<SetFavoriteOutput>(`/api/public/me/favorites`, input);
}

export interface StartSantaRunOutput {
  remaining: number;
}
/** Tells the database Santa started running for the member, and answers how many Santa achievements are still to earn. A hit is saved only against a started run. */
export function startSantaRun(): Promise<StartSantaRunOutput> {
  return api.post<StartSantaRunOutput>(`/api/public/me/santa`);
}

export interface UnblockMemberInput {
  userId: string;
}
export interface UnblockMemberOutput {
  ok: true | "__unknown__";
}
/** Removes the member's block on a gamer. */
export function unblockMember(input: UnblockMemberInput): Promise<UnblockMemberOutput> {
  const { userId, ...rest } = input;
  return api.delete<UnblockMemberOutput>(`/api/public/blocks/${encodeURIComponent(String(userId))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as UnblockMemberOutput);
}

export interface UpdateMyListInput {
  id: string;
  title?: string;
  isPublic?: boolean;
  addGameId?: string;
  removeGameId?: string;
}
export interface UpdateMyListOutput {
  id: string;
  title: string;
  isPublic: boolean;
  gameCount: number;
  added: boolean;
}
/** Renames a list, shares or hides it, or adds or removes one game. */
export function updateMyList(input: UpdateMyListInput): Promise<UpdateMyListOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateMyListOutput>(`/api/public/me/lists/${encodeURIComponent(String(id))}`, rest);
}
