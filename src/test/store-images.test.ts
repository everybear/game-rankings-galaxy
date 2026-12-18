import { describe, expect, it } from 'vitest';
import { entryImage, gameCover, gameImage, gameStore } from '../lib/stores';

const image = 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3768760/02b4d5a10e71ab41ed0258064800f9414852e90d/header_alt_assets_6.jpg?t=1796919836';
const store = 'https://store.steampowered.com/app/3768760/';

describe('official store images', () => {
  it('uses an explicit Steam image in a list without changing its store link', () => {
    expect(entryImage({ store_url: store, image_url: image })).toBe(image);
  });
  it('uses an explicit image on the game page and preserves Steam purchase links', () => {
    const game = { steam_app_id: 3768760, image_url: image, store_url: null };
    expect(gameImage(game)).toBe(image);
    expect(gameStore(game)).toBe(store);
  });
  it('keeps standard Steam images when no secure explicit image is available', () => {
    for (const image_url of ['', 'http://example.com/image.jpg', 'javascript:alert(1)']) {
      expect(entryImage({ store_url: store, image_url })).toBe('https://cdn.akamai.steamstatic.com/steam/apps/3768760/header.jpg');
      expect(gameImage({ steam_app_id: 3768760, image_url })).toBe('https://cdn.akamai.steamstatic.com/steam/apps/3768760/header.jpg');
    }
  });
  it('continues to support other official store artwork', () => {
    const image_url = 'https://www.nintendo.com/image.jpg';
    expect(entryImage({ store_url: 'https://www.nintendo.com/', image_url })).toBe(image_url);
    expect(gameImage({ steam_app_id: null, image_url })).toBe(image_url);
    expect(entryImage({})).toBeNull();
  });
  it('uses a saved tall cover on browse cards and never a wide banner in its place', () => {
    const cover = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3768760/1159a696d257cbeb3f4479be3466cfba2ae938a0/library_600x900.jpg';
    expect(gameCover({ steam_app_id: 3768760, cover_url: cover })).toBe(cover);
    expect(gameCover({ steam_app_id: 374320, cover_url: null })).toBe('https://cdn.akamai.steamstatic.com/steam/apps/374320/library_600x900.jpg');
    expect(gameCover({ steam_app_id: null, cover_url: null })).toBeNull();
    expect(gameCover({ steam_app_id: null, cover_url: 'http://example.com/cover.jpg' })).toBeNull();
  });
});
