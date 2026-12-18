import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaPlay } from "react-icons/fa";
import { FiInfo } from "react-icons/fi";
import { listMovies } from "../../helper/api_helper";
import { imageUrl, truncate } from "../../utils/format";
import useTitleModal from "./useTitleModal";

/** The featured title at the top of a browse page, picked at random per visit. */
const Hero = ({ rowKey }) => {
  const navigate = useNavigate();
  const { openTitle } = useTitleModal();
  const [title, setTitle] = useState(null);

  useEffect(() => {
    let active = true;
    listMovies(rowKey)
      .then(({ data }) => {
        const candidates = (data.results ?? []).filter((item) => item.backdropPath && item.overview);
        if (active && candidates.length) setTitle(candidates[Math.floor(Math.random() * candidates.length)]);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [rowKey]);

  if (!title) return <div className="hero hero--empty" aria-hidden="true" />;

  return (
    <section className="hero" aria-label="Featured title">
      <img className="hero__image" src={imageUrl(title.backdropPath, "original")} alt="" />
      <div className="hero__shade" />
      <div className="hero__content">
        <h1 className="hero__title">{title.title}</h1>
        <p className="hero__overview">{truncate(title.overview, 180)}</p>
        <div className="hero__actions">
          <button type="button" className="btn btn--white btn--large" onClick={() => navigate(`/watch/${title.mediaType}/${title.id}`)}>
            <FaPlay aria-hidden="true" /> Play
          </button>
          <button type="button" className="btn btn--grey btn--large" onClick={() => openTitle(title)}>
            <FiInfo aria-hidden="true" /> More info
          </button>
        </div>
      </div>
    </section>
  );
};

export default Hero;
