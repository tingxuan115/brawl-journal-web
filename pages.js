// Discard the obsolete fragment from previously saved invitations.
if (new URLSearchParams(location.hash.slice(1)).has("access")) {
  history.replaceState(null, "", location.pathname + location.search);
}
await import("./app.js?v=a932787a25b0ae81");
