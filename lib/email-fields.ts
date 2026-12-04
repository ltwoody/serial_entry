// Placeholders in email patterns look like {{Column Name}} and are replaced per spreadsheet row.
// Column names may contain spaces, dots and Thai characters, so match anything except braces.
// Shared by the email-tracking page (preview) and /api/send-email (real send) so both resolve the same way.
export const FIELD_PATTERN = /\{\{\s*([^{}]+?)\s*\}\}/g;

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cellText(row: Record<string, unknown>, column: string) {
  const value = row[column];
  return value === undefined || value === null ? '' : String(value);
}

/** Subject line: plain text, values inserted as-is. */
export function fillText(template: string, row: Record<string, unknown>) {
  return template.replace(FIELD_PATTERN, (_, col: string) => cellText(row, col));
}

/** HTML body: values are escaped so spreadsheet text can't break or inject markup. */
export function fillHtml(template: string, row: Record<string, unknown>) {
  return template.replace(FIELD_PATTERN, (_, col: string) => escapeHtml(cellText(row, col)));
}
