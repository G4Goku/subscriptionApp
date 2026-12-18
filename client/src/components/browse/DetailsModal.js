import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaPlay } from "react-icons/fa";
import { FiCheck, FiPlus, FiVolume2, FiVolumeX, FiX } from "react-icons/fi";
import { getTitleDetails } from "../../helper/api_helper";
import { errorMessage } from "../../helper/api_method";
import { useMyList } from "../../context/MyListContext";
import { formatRuntime, imageUrl, matchScore } from "../../utils/format";
import Spinner from "../Spinner";
import useTitleModal from "./useTitleModal";

const FOCUSABLE = 'a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

// commands sent to the embedded YouTube player (needs enablejsapi=1)
const playerCommand = (iframe, func) => {
  iframe?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");
};

const trailerSrc = (key) =>
  `https://www.youtube-nocookie.com/embed/${key}?autoplay=1&mute=1&controls=0&loop=1&playlist=${key}&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`;

const MoreLikeThis = ({ titles, onOpen }) => {
  if (!titles?.length) return null;
  return (
    <section className="details__more" aria-labelledby="more-like-this">
      <h3 id="more-like-this">More like this</h3>
      <ul className="more-grid">
        {titles.map((item) => (
          <li key={`${item.mediaType}-${item.id}`}>
            <button type="button" className="more-card" onClick={() => onOpen(item)}>
              {item.backdropPath && <img src={imageUrl(item.backdropPath, "w300")} alt="" loading="lazy" />}
              <span className="more-card__body">
                <span className="more-card__title">{item.title}</span>
                <span className="more-card__meta">
                  {matchScore(item.voteAverage) && <span className="match">{matchScore(item.voteAverage)}</span>} {item.releaseYear}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

const DetailsModal = () => {
  const navigate = useNavigate();
  const { current, openTitle, closeTitle } = useTitleModal();
  const { isSaved, toggle } = useMyList();
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [muted, setMuted] = useState(true);
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const playerRef = useRef(null);
  const returnFocus = useRef(null);

  const mediaType = current?.mediaType;
  const id = current?.id;
  const isOpen = Boolean(current);

  // load the title whenever the url names a different one
  useEffect(() => {
    if (!mediaType || !id) return undefined;
    let active = true;
    setDetails(null);
    setError("");
    setMuted(true);
    getTitleDetails(mediaType, id)
      .then(({ data }) => active && setDetails(data))
      .catch((err) => active && setError(errorMessage(err, "This title could not be loaded.")));
    dialogRef.current?.scrollTo?.({ top: 0 });
    return () => {
      active = false;
    };
  }, [mediaType, id]);

  // modal behaviour: scroll lock, focus in and back out, Escape, focus trap
  useEffect(() => {
    if (!isOpen) return undefined;
    returnFocus.current = document.activeElement;
    document.body.classList.add("no-scroll");
    closeRef.current?.focus();

    const onKey = (event) => {
      if (event.key === "Escape") closeTitle();
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll(FOCUSABLE)];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("no-scroll");
      returnFocus.current?.focus?.();
    };
  }, [isOpen, closeTitle]);

  if (!isOpen) return null;

  const toggleSound = () => {
    playerCommand(playerRef.current, muted ? "unMute" : "mute");
    setMuted((value) => !value);
  };

  const saved = details ? isSaved(details) : false;
  const runtime = formatRuntime(details);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && closeTitle()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="details-title" ref={dialogRef}>
        <button type="button" className="modal__close round-button" onClick={closeTitle} ref={closeRef} aria-label="Close">
          <FiX aria-hidden="true" />
        </button>

        {!details && !error && (
          <div className="modal__loading">
            <Spinner label="Loading title" />
          </div>
        )}

        {error && (
          <div className="modal__loading">
            <p id="details-title">{error}</p>
          </div>
        )}

        {details && (
          <>
            <div className="details__media">
              {details.trailerKey ? (
                <iframe
                  ref={playerRef}
                  className="details__trailer"
                  src={trailerSrc(details.trailerKey)}
                  title={`${details.title} trailer`}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  tabIndex={-1}
                />
              ) : (
                details.backdropPath && <img className="details__backdrop" src={imageUrl(details.backdropPath, "w1280")} alt="" />
              )}
              <div className="details__shade" />
              <div className="details__headline">
                <h2 id="details-title">{details.title}</h2>
                <div className="details__actions">
                  <button type="button" className="btn btn--white" onClick={() => navigate(`/watch/${details.mediaType}/${details.id}`)}>
                    <FaPlay aria-hidden="true" /> Play
                  </button>
                  <button
                    type="button"
                    className="round-button"
                    onClick={() => toggle(details)}
                    aria-pressed={saved}
                    aria-label={saved ? "Remove from My List" : "Add to My List"}
                  >
                    {saved ? <FiCheck aria-hidden="true" /> : <FiPlus aria-hidden="true" />}
                  </button>
                  {details.trailerKey && (
                    <button type="button" className="round-button round-button--end" onClick={toggleSound} aria-label={muted ? "Turn trailer sound on" : "Turn trailer sound off"}>
                      {muted ? <FiVolumeX aria-hidden="true" /> : <FiVolume2 aria-hidden="true" />}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="details__body">
              <div className="details__main">
                <p className="details__meta">
                  {matchScore(details.voteAverage) && <span className="match">{matchScore(details.voteAverage)}</span>}
                  {details.releaseYear && <span>{details.releaseYear}</span>}
                  {details.maturityRating && <span className="badge">{details.maturityRating}</span>}
                  {runtime && <span>{runtime}</span>}
                  <span className="badge">HD</span>
                </p>
                {details.tagline && <p className="details__tagline">{details.tagline}</p>}
                <p className="details__overview">{details.overview || "No description is available for this title."}</p>
              </div>
              <dl className="details__facts">
                {details.cast?.length > 0 && (
                  <div>
                    <dt>Cast</dt>
                    <dd>{details.cast.join(", ")}</dd>
                  </div>
                )}
                {details.genres?.length > 0 && (
                  <div>
                    <dt>Genres</dt>
                    <dd>{details.genres.join(", ")}</dd>
                  </div>
                )}
                {details.creators?.length > 0 && (
                  <div>
                    <dt>{details.mediaType === "tv" ? "Created by" : "Director"}</dt>
                    <dd>{details.creators.join(", ")}</dd>
                  </div>
                )}
              </dl>
            </div>

            <MoreLikeThis titles={details.recommendations} onOpen={openTitle} />
          </>
        )}
      </div>
    </div>
  );
};

export default DetailsModal;
