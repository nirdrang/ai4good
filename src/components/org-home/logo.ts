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

const SIGNATURES: readonly (readonly (number | null)[])[] = [
  [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  [0xff, 0xd8, 0xff],
  [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x45, 0x42, 0x50],
];

async function hasImageSignature(file: File): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  return SIGNATURES.some((signature) =>
    signature.every((byte, index) => byte === null || head[index] === byte),
  );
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
  if (!(await hasImageSignature(file).catch(() => false)))
    return { ok: false, reason: LOGO_UNREADABLE };
  const src = await dataUrl(file).catch(() => null);
  if (src === null || !(await opensAsImage(src))) return { ok: false, reason: LOGO_UNREADABLE };
  return { ok: true, logo: { src } };
}
