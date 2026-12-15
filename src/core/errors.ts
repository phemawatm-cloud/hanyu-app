// Error codes shared by the layers (requirements 3.2). The UI maps codes to Thai text.
export class ContentError extends Error {
  readonly code: 'not-found' | 'corrupt';
  constructor(code: 'not-found' | 'corrupt', detail = '') { super(`content ${code}${detail ? `: ${detail}` : ''}`); this.code = code; }
}
export class StorageError extends Error {
  readonly code: 'full' | 'corrupt' | 'unavailable';
  constructor(code: 'full' | 'corrupt' | 'unavailable', detail = '') { super(`storage ${code}${detail ? `: ${detail}` : ''}`); this.code = code; }
}
export class BackupFormatError extends Error {
  readonly code: 'not-json' | 'wrong-format' | 'unsupported-version' | 'bad-checksum' | 'bad-data' | 'has-audio';
  constructor(code: BackupFormatError['code'], detail = '') { super(`backup ${code}${detail ? `: ${detail}` : ''}`); this.code = code; }
}
export class RecognizerError extends Error {
  readonly code: 'not-ready' | 'remote-model' | 'bad-audio';
  constructor(code: RecognizerError['code'], detail = '') { super(`recognizer ${code}${detail ? `: ${detail}` : ''}`); this.code = code; }
}
