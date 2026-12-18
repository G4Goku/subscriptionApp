import React, { useEffect, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { listMovies } from "../../helper/api_helper";
import TitleCard from "./TitleCard";

/** A titled, horizontally scrolling row of one catalogue category. */
const Row = ({ title, rowKey, poster = false }) => {
  const [titles, setTitles] = useState(null);
  const [failed, setFailed] = useState(false);
  const [edges, setEdges] = useState({ start: true, end: false });
  const track = useRef(null);

  useEffect(() => {
    let active = true;
    listMovies(rowKey)
      .then(({ data }) => active && setTitles(data.results ?? []))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [rowKey]);

  const measure = () => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  };

  useEffect(measure, [titles]);

  const page = (direction) => {
    const el = track.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: "smooth" });
  };

  // an empty or failed row is left out rather than shown as a gap
  if (failed || (titles && titles.length === 0)) return null;

  const headingId = `row-${rowKey}`;
  return (
    <section className={`row${poster ? " row--poster" : ""}`} aria-labelledby={headingId}>
      <h2 id={headingId} className="row__title">
        {title}
      </h2>
      <div className="row__frame">
        {!edges.start && (
          <button type="button" className="row__arrow row__arrow--prev" onClick={() => page(-1)} aria-label={`Scroll ${title} back`}>
            <FiChevronLeft aria-hidden="true" />
          </button>
        )}
        <div className="row__track" ref={track} onScroll={measure}>
          {titles
            ? titles.map((item) => <TitleCard key={`${item.mediaType}-${item.id}`} title={item} poster={poster} />)
            : Array.from({ length: 6 }, (_, index) => <div key={index} className="title-card title-card--skeleton" aria-hidden="true" />)}
        </div>
        {!edges.end && titles && (
          <button type="button" className="row__arrow row__arrow--next" onClick={() => page(1)} aria-label={`Scroll ${title} forward`}>
            <FiChevronRight aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
};

export default Row;
