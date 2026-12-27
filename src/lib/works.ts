import type { Work, WorkVideo } from "../data/works";

/** 表示する作品だけを返す。includePending は開発サーバーでの確認用 */
export function getVisibleWorks(
  works: Work[],
  { includePending }: { includePending: boolean },
): Work[] {
  if (includePending) return works;
  return works
    .filter((work) => work.published)
    .map((work) => (work.extraLink?.published ? work : { ...work, extraLink: undefined }));
}

/** 紹介で流す動画。ムービー、キャプチャの順に選び、なければ null */
export function pickVideo(work: Work): WorkVideo | null {
  return work.movie ?? work.capture ?? null;
}
