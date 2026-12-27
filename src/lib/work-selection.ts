export const WORK_SELECT_EVENT = "work:select";

export type WorkSelection = {
  color: string;
  imageSrc: string;
  videoSrc: string | null;
  orientation: "portrait" | "landscape";
};

/** 選ばれた作品を知らせる。null は待機に戻る合図 */
export function announceSelection(selection: WorkSelection | null): void {
  document.dispatchEvent(new CustomEvent(WORK_SELECT_EVENT, { detail: selection }));
}

export function onSelection(listener: (selection: WorkSelection | null) => void): void {
  document.addEventListener(WORK_SELECT_EVENT, (event) => {
    listener((event as CustomEvent<WorkSelection | null>).detail);
  });
}
