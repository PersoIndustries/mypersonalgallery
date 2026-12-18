/** Own-folder storage path behind an /api/public/images URL, or null. */
export function ownImagePath(url: string, userId: string): string | null {
  const m = /^\/api\/public\/images\/([0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:jpg|jpeg|png|webp|gif|avif))$/i.exec(url ?? '');
  return m && m[1]!.startsWith(`${userId}/`) ? m[1]! : null;
}
