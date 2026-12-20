import { faker } from "@faker-js/faker";
import {
  getAllNetworks,
  type NetworkConfig,
} from "@/components/SocialNetworkIcon";

// an address of the service itself: a foreign one is shown as a plain link
const LINKS: Record<string, string> = {
  youtubeplaylist: "youtube.com/playlist?list=TEST",
  youtubemusic: "music.youtube.com/playlist?list=TEST",
  spotifyplaylist: "open.spotify.com/playlist/TEST",
  applemusic: "music.apple.com/playlist/TEST",
  soundcloudplaylist: "soundcloud.com/test/sets/TEST",
  deezer: "deezer.com/playlist/TEST",
  tidal: "tidal.com/playlist/TEST",
  zoom: "zoom.us/j/TEST",
  googlemaps: "maps.app.goo.gl/TEST",
  googledrive: "drive.google.com/drive/folders/TEST",
  notion: "notion.so/TEST",
  stackoverflow: "stackoverflow.com/users/TEST",
  monobank: "send.monobank.ua/jar/TEST",
};

/** Fake but well-formed value matching what the network expects */
function randomValue(network: NetworkConfig): string {
  switch (network.valueType) {
    case "number":
      return `+380${faker.string.numeric(9)}`;
    case "mail":
      return faker.internet.exampleEmail().toLowerCase();
    case "link":
      // without the scheme, urlPrefix adds https://
      return `${LINKS[network.id] ?? "example.com/"}${faker.string.alphanumeric(8)}`;
    case "wifi":
      return `WIFI:T:WPA;S:${faker.word.noun()}-${faker.string.numeric(3)};P:${faker.internet.password({ length: 12 })};;`;
    case "secret":
      return faker.internet.password({ length: 14 });
    case "text":
      return faker.lorem.sentence();
    case "card":
      return faker.string.numeric(13);
    case "wallet":
      // deliberately not a real address, so nobody can send money to it
      return `TEST-${faker.string.alphanumeric(30)}`;
    default:
      return faker.internet.username().toLowerCase();
  }
}

/** Debug helper: every network with new random data on each call */
export function generateRandomNetworks() {
  return getAllNetworks().map((network) => ({
    id: network.repeatable
      ? `${network.id}#${faker.string.alphanumeric(6)}`
      : network.id,
    value: randomValue(network),
    title: network.repeatable ? faker.music.genre() : undefined,
    enabled: true,
  }));
}
