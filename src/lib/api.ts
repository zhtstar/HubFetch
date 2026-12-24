// Firefox exposes browser, older Chromium versions expose chrome.
export const api: typeof browser =
  typeof browser !== "undefined"
    ? browser
    : (globalThis as typeof globalThis & { chrome: typeof browser }).chrome;
export const firefox = api.runtime.getURL("").startsWith("moz-extension://");
export const optionalData: browser.permissions.Permissions = {
  data_collection: ["websiteContent", "searchTerms", "browsingActivity"],
};
