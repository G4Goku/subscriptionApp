const IMAGE_BASE = "https://image.tmdb.org/t/p";

/** TMDB image url at a sensible size for where it is shown. */
export const imageUrl = (path, size = "w780") => (path ? `${IMAGE_BASE}/${size}${path}` : null);

export const formatMoney = (amount, currency = "usd") => {
  const value = (amount ?? 0) / 100;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency.toUpperCase(),
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    }).format(value);
  } catch (error) {
    return `${value.toFixed(2)} ${currency.toUpperCase()}`;
  }
};

export const formatDate = (value) => {
  if (!value) return null;
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
};

export const formatRuntime = (title) => {
  if (title?.mediaType === "tv" && title.seasons) {
    return `${title.seasons} season${title.seasons === 1 ? "" : "s"}`;
  }
  if (!title?.runtime) return null;
  const hours = Math.floor(title.runtime / 60);
  const minutes = title.runtime % 60;
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
};

/** TMDB rates out of 10; shown the way a streaming service shows a match. */
export const matchScore = (voteAverage) => (voteAverage ? `${Math.round(voteAverage * 10)}% match` : null);

export const truncate = (text, length) => (text && text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text);

export const titleKey = (title) => `${title.mediaType}-${title.id}`;

/** `movie-603` in the url ⇄ { mediaType, id }. */
export const parseTitleKey = (key) => {
  const match = /^(movie|tv)-(\d+)$/.exec(key || "");
  return match ? { mediaType: match[1], id: Number(match[2]) } : null;
};

const STATUS_LABELS = {
  active: "Active",
  trialing: "Free trial",
  past_due: "Payment failed",
  unpaid: "Unpaid",
  canceled: "Cancelled",
  incomplete: "Payment incomplete",
  incomplete_expired: "Expired",
  paused: "Paused",
};

export const statusLabel = (status) => STATUS_LABELS[status] || status;
