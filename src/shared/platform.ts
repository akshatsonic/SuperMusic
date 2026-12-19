export type HostOs = 'windows' | 'macos' | 'linux';

export function detectHostOs(): HostOs {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = `${navigator.userAgent} ${navigator.platform ?? ''}`.toLowerCase();
  if (ua.includes('mac')) return 'macos';
  if (ua.includes('linux') && !ua.includes('android')) return 'linux';
  return 'windows';
}

export function supportsDocumentPip(): boolean {
  return (
    typeof window !== 'undefined' && Boolean(window.documentPictureInPicture)
  );
}
