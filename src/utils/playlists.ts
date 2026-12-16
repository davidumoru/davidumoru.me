import { getSpotifyEmbed } from "./spotify";

export type Playlist = {
  id: string;
  url: string;
  title: string;
  cover?: string;
  note?: string;
};

export async function getPlaylist(entry: {
  id: string;
  data: { url: string; note?: string };
}): Promise<Playlist> {
  const { url, note } = entry.data;
  const data = await getSpotifyEmbed(url);
  return {
    id: entry.id,
    url,
    note,
    title: data.title ?? entry.id,
    cover: data.thumbnail_url,
  };
}
