// Content-Disposition filename is untrusted editorial metadata, never a path.
// Keep a conservative ASCII filename for consistent browser and OS handling.
export function safeDownloadFilename(value: string): string {
  const name = value
    .normalize('NFKC')
    .replace(/[^A-Za-z0-9._ -]/g, '_')
    .replace(/^[. ]+|[. ]+$/g, '')
    .slice(0, 180)
    .replace(/[. ]+$/g, '')
  if (!name || /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(name)) return 'download.txt'
  return name
}
