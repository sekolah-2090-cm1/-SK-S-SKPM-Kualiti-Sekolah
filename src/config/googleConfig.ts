export const DEFAULT_GOOGLE_SHEET_ID =
  '1A4JK0Y2w8Qy7R0FPUY6JRhNlivKN5D6hTzG7J0GMLP8';

export const DEFAULT_GOOGLE_DRIVE_FOLDER_ID =
  '1--leBUK-c3joz0DebR-Qx380dlCk1hw4';

export const DEFAULT_GOOGLE_SHEET_SYNC_URL =
  'https://script.google.com/macros/s/AKfycbyIAI6uIxLP8Z1FdYdy0BPsrz1ZKZcYapfPp8uWXsjWPyxnaPSbNP2vUNLwYTX23WDYlQ/exec';

export function getGoogleSheetId(): string {
  const envId = import.meta.env.VITE_GOOGLE_SHEET_ID;
  if (typeof envId === 'string' && envId.trim()) {
    return envId.trim();
  }
  return DEFAULT_GOOGLE_SHEET_ID;
}

export function getGoogleDriveFolderId(): string {
  const envFolder = import.meta.env.VITE_GOOGLE_DRIVE_FOLDER_ID;
  if (typeof envFolder === 'string' && envFolder.trim()) {
    return envFolder.trim();
  }
  return DEFAULT_GOOGLE_DRIVE_FOLDER_ID;
}

export function getGoogleSheetUrl(): string {
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(getGoogleSheetId())}/edit`;
}

export function getGoogleDriveFolderUrl(): string {
  return `https://drive.google.com/drive/folders/${encodeURIComponent(getGoogleDriveFolderId())}`;
}
