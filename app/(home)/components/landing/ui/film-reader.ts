/** One picture of a film, and where it lies in the file. */
export type FilmFrame = {
  offset: number;
  size: number;
  /** Seconds. */
  time: number;
  /** Decodes on its own. Any other also takes every frame since the last key. */
  key: boolean;
};

export type FilmFile = {
  config: VideoDecoderConfig;
  frames: FilmFrame[];
  /** Seconds. */
  length: number;
};

type Box = { from: number; to: number };

/**
 * Reads an H.264 file as `bun run landing:clips` writes it, not just any MP4:
 * one track, whose frames lie one after another in the order they are shown.
 */
export function readFilm(file: ArrayBuffer): FilmFile {
  const view = new DataView(file);
  const number = (at: number) => view.getUint32(at);

  /** Follows a path of boxes. Each starts with its size and its type. */
  const find = (path: string[], { from, to }: Box): Box => {
    const [type, ...inner] = path;
    for (let at = from; at < to; at += Math.max(number(at), 8)) {
      const name = String.fromCharCode(...new Uint8Array(file, at + 4, 4));
      if (name !== type) continue;
      const box = { from: at + 8, to: at + number(at) };
      return inner.length > 0 ? find(inner, box) : box;
    }
    throw new Error(`The film has no ${type}`);
  };

  const track = find(["moov", "trak", "mdia"], {
    from: 0,
    to: file.byteLength,
  });
  const tables = find(["minf", "stbl"], track);
  /** The numbers of a table. Their count, or that of their pairs, is first. */
  const table = (type: string, at = 4, columns = 1) => {
    const start = find([type], tables).from + at;
    return Array.from({ length: number(start) * columns }, (_, i) =>
      number(start + 4 + i * 4),
    );
  };

  // The first entry's own fields come before the boxes it holds.
  const { from, to } = find(["stsd"], tables);
  const avcC = find(["avcC"], { from: from + 94, to });
  const description = new Uint8Array(file, avcC.from, avcC.to - avcC.from);
  const profile = Array.from(description.subarray(1, 4), (byte) =>
    byte.toString(16).padStart(2, "0"),
  );

  const rate = number(find(["mdhd"], track).from + 12);
  const lengths = table("stts", 4, 2).flatMap((count, i, list) =>
    i % 2 === 0 ? Array<number>(count).fill(list[i + 1]) : [],
  );
  const keys = new Set(table("stss"));
  let [offset] = table("stco");
  let time = 0;
  const frames = table("stsz", 8).map((size, i) => {
    const frame = { offset, size, time: time / rate, key: keys.has(i + 1) };
    offset += size;
    time += lengths[i];
    return frame;
  });

  return {
    config: { codec: `avc1.${profile.join("")}`, description },
    frames,
    length: time / rate,
  };
}
