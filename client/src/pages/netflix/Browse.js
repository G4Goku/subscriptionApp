import React from "react";
import Hero from "../../components/browse/Hero";
import Row from "../../components/browse/Row";

// each key maps to a row the server knows how to fetch (see movies.sevice.js)
const CATEGORIES = {
  home: {
    hero: "trending",
    rows: [
      { rowKey: "originals", title: "Only on Netflix", poster: true },
      { rowKey: "trending", title: "Trending now" },
      { rowKey: "topRated", title: "Top rated" },
      { rowKey: "action", title: "Action thrillers" },
      { rowKey: "comedy", title: "Comedies" },
      { rowKey: "sciFi", title: "Sci-fi" },
      { rowKey: "horror", title: "Horror" },
      { rowKey: "romance", title: "Romance" },
      { rowKey: "documentary", title: "Documentaries" },
    ],
  },
  tv: {
    hero: "popularTv",
    rows: [
      { rowKey: "originals", title: "Netflix series", poster: true },
      { rowKey: "trendingTv", title: "Trending TV" },
      { rowKey: "popularTv", title: "Popular on TV" },
      { rowKey: "topRatedTv", title: "Critically acclaimed series" },
      { rowKey: "crimeTv", title: "Crime TV" },
      { rowKey: "animationTv", title: "Animation" },
      { rowKey: "docuseries", title: "Docuseries" },
    ],
  },
  movies: {
    hero: "trendingMovies",
    rows: [
      { rowKey: "trendingMovies", title: "Trending films", poster: true },
      { rowKey: "popularMovies", title: "Popular films" },
      { rowKey: "topRated", title: "Top rated films" },
      { rowKey: "action", title: "Action" },
      { rowKey: "comedy", title: "Comedy" },
      { rowKey: "sciFi", title: "Sci-fi" },
      { rowKey: "horror", title: "Horror" },
      { rowKey: "romance", title: "Romance" },
      { rowKey: "documentary", title: "Documentaries" },
    ],
  },
};

const Browse = ({ category = "home" }) => {
  const { hero, rows } = CATEGORIES[category] ?? CATEGORIES.home;
  return (
    <>
      <Hero key={category} rowKey={hero} />
      <div className="rows">
        {rows.map((row) => (
          <Row key={`${category}-${row.rowKey}`} {...row} />
        ))}
      </div>
    </>
  );
};

export default Browse;
