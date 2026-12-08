import { LOGO_UNREADABLE, logoFileProblem, type Logo } from "./model";

export type LogoRead =
  | { readonly ok: true; readonly logo: Logo }
  | { readonly ok: false; readonly reason: string };

const LOGO_LONGEST_SIDE = 512;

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

function decode(file: File): Promise<HTMLImageElement | null> {
  const url = URL.createObjectURL(file);
  return new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.naturalWidth > 0 ? image : null);
    image.onerror = () => resolve(null);
    image.src = url;
  }).finally(() => URL.revokeObjectURL(url));
}

function shrink(image: HTMLImageElement): string | null {
  const scale = Math.min(1, LOGO_LONGEST_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const webp = canvas.toDataURL("image/webp", 0.9);
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/png");
}

export async function readLogo(file: File): Promise<LogoRead> {
  const problem = logoFileProblem(file);
  if (problem) return { ok: false, reason: problem };
  if (!(await hasImageSignature(file).catch(() => false)))
    return { ok: false, reason: LOGO_UNREADABLE };
  const image = await decode(file);
  const src = image ? shrink(image) : null;
  if (src === null) return { ok: false, reason: LOGO_UNREADABLE };
  return { ok: true, logo: { src } };
}
