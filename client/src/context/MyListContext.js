import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import * as api from "../helper/api_helper";
import { errorMessage } from "../helper/api_method";

const MyListContext = createContext(null);

const keyOf = (mediaType, id) => `${mediaType}:${id}`;

export const MyListProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    api
      .getMyList()
      .then(({ data }) => setItems(data.items ?? []))
      .catch(() => setItems([]))
      .finally(() => setLoaded(true));
  }, []);

  const saved = useMemo(() => new Set(items.map((item) => keyOf(item.mediaType, item.tmdbId))), [items]);

  const isSaved = useCallback((title) => saved.has(keyOf(title.mediaType, title.id)), [saved]);

  /** Adds or removes a title, updating the UI first and rolling back on failure. */
  const toggle = useCallback(
    async (title) => {
      const previous = items;
      const wasSaved = saved.has(keyOf(title.mediaType, title.id));
      const item = {
        tmdbId: title.id,
        mediaType: title.mediaType,
        title: title.title,
        posterPath: title.posterPath,
        backdropPath: title.backdropPath,
      };
      setItems(
        wasSaved
          ? previous.filter((entry) => keyOf(entry.mediaType, entry.tmdbId) !== keyOf(title.mediaType, title.id))
          : [{ ...item, addedAt: new Date().toISOString() }, ...previous]
      );
      try {
        const { data } = wasSaved
          ? await api.removeFromMyList(title.mediaType, title.id)
          : await api.addToMyList(item);
        setItems(data.items ?? []);
        toast.success(wasSaved ? `Removed ${title.title} from My List` : `Added ${title.title} to My List`);
      } catch (error) {
        setItems(previous);
        toast.error(errorMessage(error, "My List could not be updated. Try again."));
      }
    },
    [items, saved]
  );

  const value = useMemo(() => ({ items, loaded, isSaved, toggle }), [items, loaded, isSaved, toggle]);
  return <MyListContext.Provider value={value}>{children}</MyListContext.Provider>;
};

export const useMyList = () => {
  const context = useContext(MyListContext);
  if (!context) throw new Error("useMyList must be used inside MyListProvider");
  return context;
};
