import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { searchTitles } from "../../helper/api_helper";
import { errorMessage } from "../../helper/api_method";
import TitleCard from "../../components/browse/TitleCard";
import Spinner from "../../components/Spinner";

const DEBOUNCE_MS = 300;

const Search = () => {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get("q") ?? "").trim();
  const [state, setState] = useState({ status: "idle", results: [], error: "" });

  useEffect(() => {
    if (!query) {
      setState({ status: "idle", results: [], error: "" });
      return undefined;
    }
    let active = true;
    setState((current) => ({ ...current, status: "loading" }));
    // wait for a pause in typing before asking the server
    const timer = setTimeout(() => {
      searchTitles(query)
        .then(({ data }) => active && setState({ status: "ready", results: data.results ?? [], error: "" }))
        .catch((error) => active && setState({ status: "failed", results: [], error: errorMessage(error) }));
    }, DEBOUNCE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="page-grid">
      {query && (
        <h1 className="page-grid__title">
          Results for “{query}”
        </h1>
      )}
      {!query && <p className="empty">Search for films and series by title.</p>}
      {state.status === "loading" && state.results.length === 0 && <Spinner label="Searching" />}
      {state.status === "failed" && (
        <p className="empty" role="alert">
          {state.error}
        </p>
      )}
      {state.status === "ready" && state.results.length === 0 && (
        <div className="empty">
          <p>Nothing matches “{query}”.</p>
          <p>Try another title, or a shorter search.</p>
        </div>
      )}
      {state.results.length > 0 && (
        <div className="grid" aria-busy={state.status === "loading"}>
          {state.results.map((title) => (
            <TitleCard key={`${title.mediaType}-${title.id}`} title={title} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Search;
