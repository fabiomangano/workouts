import { settingsApi } from "../../apis/settings";

let pending = Promise.resolve();

export function queuePreferenceUpdate(changes: Parameters<typeof settingsApi.update>[0]) {
  const result = pending.then(() => settingsApi.update(changes));
  pending = result.then(() => {}, () => {});
  return result;
}

export function waitForPreferenceWrites() {
  return pending;
}
