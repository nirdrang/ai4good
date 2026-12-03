import { LOGO_UNREADABLE, logoFileProblem, type Logo } from "./model";

export type LogoRead =
  | { readonly ok: true; readonly logo: Logo }
  | { readonly ok: false; readonly reason: string };

function dataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function opensAsImage(src: string): Promise<boolean> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.naturalWidth > 0);
    image.onerror = () => resolve(false);
    image.src = src;
  });
}

export async function readLogo(file: File): Promise<LogoRead> {
  const problem = logoFileProblem(file);
  if (problem) return { ok: false, reason: problem };
  const src = await dataUrl(file).catch(() => null);
  if (src === null || !(await opensAsImage(src))) return { ok: false, reason: LOGO_UNREADABLE };
  return { ok: true, logo: { src } };
}
