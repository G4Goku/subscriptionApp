import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { parseTitleKey, titleKey } from "../../utils/format";

const PARAM = "title";

/**
 * The details modal lives in the url (?title=movie-603), so it can be linked to,
 * survives a reload, and the browser's back button closes it.
 */
const useTitleModal = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const current = parseTitleKey(searchParams.get(PARAM));

  const openTitle = useCallback(
    (title) => {
      setSearchParams((params) => {
        const next = new URLSearchParams(params);
        next.set(PARAM, titleKey(title));
        return next;
      });
    },
    [setSearchParams]
  );

  const closeTitle = useCallback(() => {
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params);
        next.delete(PARAM);
        return next;
      },
      { replace: true }
    );
  }, [setSearchParams]);

  return { current, openTitle, closeTitle };
};

export default useTitleModal;
