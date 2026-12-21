// Compile-time check (tsc, strict): the analysis and digest results are typed, not Record<string, unknown>.
// Run by `npm run typecheck:tests`. Nothing here executes.
import type { FotoHub, VideoAnalysisResult, VideoProjectDigest } from "../../src/index.js";

type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Assert<T extends true> = T;

export type _NotRecord1 = Assert<Equals<Equals<VideoAnalysisResult, Record<string, unknown>>, false>>;
export type _NotRecord2 = Assert<Equals<Equals<VideoProjectDigest, Record<string, unknown>>, false>>;

export async function use(client: FotoHub): Promise<void> {
  const cuts = await client.detectVideoScenes({ url: "https://e.com/a.mp4" });
  const first: number | undefined = cuts.cuts?.[0];
  const dur: number | undefined = cuts.duration;
  const silence = await client.detectVideoSilence({ url: "https://e.com/a.mp3" });
  const ranges = silence.ranges;
  const total: number | undefined = silence.totalSilentDuration;
  const beats = await client.detectVideoBeats({ url: "https://e.com/a.mp3" });
  const bpm: number | undefined = beats.bpm;
  const confident: boolean | undefined = beats.confident;
  const cost: number | undefined = beats.cost_usd;
  const spend: number | undefined = beats.billing?.cost_usd;
  const extra: unknown = beats["someFutureField"]; // the index signature keeps new server fields readable

  const d = await client.digestVideoProject("p");
  const fps: number | undefined = d.digest?.project?.fps;
  const clipId: string | undefined = d.digest?.clips?.[0]?.id;
  const trackKind: string | undefined = d.digest?.tracks?.[0]?.kind;
  void [first, dur, ranges, total, bpm, confident, cost, spend, extra, fps, clipId, trackKind];
}
