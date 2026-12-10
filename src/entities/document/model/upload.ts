import { MAX_FILE_SIZE_BYTES } from '@/shared/api';
import { ACCEPTED_MIME } from './catalog';

export type UploadSource = 'camera' | 'gallery' | 'files' | 'unknown';

export function documentFileError(file: Pick<File, 'type' | 'size'>) {
  if (!ACCEPTED_MIME.some((mime) => mime === file.type)) return 'upload.error.unsupported_type';
  if (file.size > MAX_FILE_SIZE_BYTES) return 'upload.error.too_large';
  return null;
}
