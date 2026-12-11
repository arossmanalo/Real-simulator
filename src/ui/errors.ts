/**
 * Plain words for a failure, for messages that start "Could not …: ".
 * Browser storage errors name a cause and a next step instead of raw DOMException text.
 */
export function describeError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'QuotaExceededError') {
      return 'this browser is out of space for saves. Export and delete saves you no longer need, then try again.';
    }
    if (error.name === 'InvalidStateError' || error.name === 'SecurityError' || error.name === 'UnknownError') {
      return 'this browser would not let Paddock use its save storage. Private windows and some privacy settings block it; open Paddock in a normal window and try again.';
    }
    if (error.name === 'VersionError') {
      return 'a newer copy of Paddock is open in another tab. Close the other tabs and reload this one.';
    }
  }
  return error instanceof Error ? error.message : String(error);
}
