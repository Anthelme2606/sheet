export function parseSheetUrl(input: string): { sheetId: string; gid: string | null } {
  const url = new URL(input);
  if (!['docs.google.com'].includes(url.hostname)) {
    throw new Error('Hôte non autorisé: ' + url.hostname);
  }
  const m = url.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!m) throw new Error('Chemin Google Sheets invalide');
  const gid = url.searchParams.get('gid');
  return { sheetId: m[1], gid };
}
