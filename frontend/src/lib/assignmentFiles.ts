const DATABASE_NAME = 'learnsphere-assignment-files';
const STORE_NAME = 'files';
const FILE_REFERENCE_PREFIX = 'idb:';
const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'odt',
  'rtf',
  'txt',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'zip'
]);

export const MAX_ASSIGNMENT_FILE_SIZE = 15 * 1024 * 1024;
export const ASSIGNMENT_FILE_ACCEPT = '.pdf,.doc,.docx,.odt,.rtf,.txt,.png,.jpg,.jpeg,.webp,.zip';

interface StoredAssignmentFile {
  id: string;
  name: string;
  type: string;
  blob: Blob;
}

function openAssignmentFileDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('File storage is unavailable in this browser.'));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open assignment file storage.'));
    request.onblocked = () => reject(new Error('Assignment file storage is blocked by another browser tab.'));
  });
}

export function validateAssignmentFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!extension || !ALLOWED_EXTENSIONS.has(extension)) {
    return 'Choose a PDF, Word, text, image, or ZIP file.';
  }
  if (file.size === 0) return 'The selected file is empty.';
  if (file.size > MAX_ASSIGNMENT_FILE_SIZE) return 'The selected file exceeds the 15 MB limit.';
  return null;
}

export function isAssignmentFileReference(reference: string): boolean {
  return reference.startsWith(FILE_REFERENCE_PREFIX);
}

export async function saveAssignmentFile(file: File): Promise<string> {
  const validationError = validateAssignmentFile(file);
  if (validationError) throw new Error(validationError);

  const db = await openAssignmentFileDatabase();
  const id = crypto.randomUUID();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const record: StoredAssignmentFile = {
      id,
      name: file.name,
      type: file.type || 'application/octet-stream',
      blob: file
    };
    transaction.objectStore(STORE_NAME).put(record);
    transaction.oncomplete = () => {
      db.close();
      resolve(`${FILE_REFERENCE_PREFIX}${id}`);
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error || new Error('Could not save the assignment file.'));
    };
    transaction.onabort = () => {
      db.close();
      reject(transaction.error || new Error('Assignment file storage was interrupted.'));
    };
  });
}

export async function deleteAssignmentFile(reference: string): Promise<void> {
  if (!isAssignmentFileReference(reference)) return;
  const db = await openAssignmentFileDatabase();
  const id = reference.slice(FILE_REFERENCE_PREFIX.length);

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error || new Error('Could not remove the unused assignment file.'));
    };
    transaction.onabort = () => {
      db.close();
      reject(transaction.error || new Error('Assignment file cleanup was interrupted.'));
    };
  });
}

export async function downloadAssignmentFile(reference: string): Promise<void> {
  if (!isAssignmentFileReference(reference)) {
    throw new Error('This assignment file is not available in browser storage.');
  }

  const db = await openAssignmentFileDatabase();
  const id = reference.slice(FILE_REFERENCE_PREFIX.length);
  const record = await new Promise<StoredAssignmentFile>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => {
      if (!request.result) {
        reject(new Error('This file is missing from this browser. Ask the instructor to upload it again.'));
        return;
      }
      resolve(request.result as StoredAssignmentFile);
    };
    request.onerror = () => reject(request.error || new Error('Could not read the assignment file.'));
    transaction.oncomplete = () => db.close();
    transaction.onerror = () => {
      db.close();
      reject(transaction.error || new Error('Could not read the assignment file.'));
    };
  });

  const objectUrl = URL.createObjectURL(record.blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = record.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
