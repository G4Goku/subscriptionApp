import React from "react";
import { useNavigate } from "react-router-dom";
import { FaPlay } from "react-icons/fa";
import { FiCheck, FiChevronDown, FiPlus } from "react-icons/fi";
import { useMyList } from "../../context/MyListContext";
import { imageUrl, matchScore } from "../../utils/format";
import useTitleModal from "./useTitleModal";

/**
 * One title in a row or grid. The artwork opens the details modal; on hover or
 * keyboard focus a panel offers play, My List and more info.
 */
const TitleCard = ({ title, poster = false }) => {
  const navigate = useNavigate();
  const { openTitle } = useTitleModal();
  const { isSaved, toggle } = useMyList();
  const saved = isSaved(title);
  const src = poster ? imageUrl(title.posterPath || title.backdropPath, "w342") : imageUrl(title.backdropPath || title.posterPath, "w500");

  return (
    <article className={`title-card${poster ? " title-card--poster" : ""}`}>
      <button type="button" className="title-card__art" onClick={() => openTitle(title)} aria-label={`More info about ${title.title}`}>
        {src ? <img src={src} alt="" loading="lazy" /> : <span className="title-card__fallback">{title.title}</span>}
        {!poster && <span className="title-card__name">{title.title}</span>}
      </button>
      <div className="title-card__panel">
        <div className="title-card__actions">
          <button type="button" className="round-button round-button--light" onClick={() => navigate(`/watch/${title.mediaType}/${title.id}`)} aria-label={`Play ${title.title}`}>
            <FaPlay aria-hidden="true" />
          </button>
          <button type="button" className="round-button" onClick={() => toggle(title)} aria-label={saved ? `Remove ${title.title} from My List` : `Add ${title.title} to My List`} aria-pressed={saved}>
            {saved ? <FiCheck aria-hidden="true" /> : <FiPlus aria-hidden="true" />}
          </button>
          <button type="button" className="round-button round-button--end" onClick={() => openTitle(title)} aria-label={`More info about ${title.title}`}>
            <FiChevronDown aria-hidden="true" />
          </button>
        </div>
        <p className="title-card__meta">
          {matchScore(title.voteAverage) && <span className="match">{matchScore(title.voteAverage)}</span>}
          {title.releaseYear && <span>{title.releaseYear}</span>}
          <span className="badge">{title.mediaType === "tv" ? "Series" : "Film"}</span>
        </p>
      </div>
    </article>
  );
};

export default TitleCard;
