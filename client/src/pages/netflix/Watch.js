import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import { getTitleDetails } from "../../helper/api_helper";
import { errorMessage } from "../../helper/api_method";
import { imageUrl } from "../../utils/format";
import Spinner from "../../components/Spinner";
import "../../styles/browse.css";

/**
 * The player screen. There is no licensed video behind a TMDB title, so the
 * player streams the title's official trailer from YouTube.
 */
const Watch = () => {
  const { mediaType, id } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getTitleDetails(mediaType, id)
      .then(({ data }) => active && setTitle(data))
      .catch((err) => active && setError(errorMessage(err, "This title could not be loaded.")));
    return () => {
      active = false;
    };
  }, [mediaType, id]);

  // back to wherever the viewer came from, or the catalogue on a direct visit
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/browse"));

  return (
    <div className="watch">
      <button type="button" className="watch__back" onClick={goBack} aria-label="Back to browsing">
        <FiArrowLeft aria-hidden="true" />
      </button>

      {!title && !error && <Spinner fullPage label="Loading player" />}

      {error && (
        <div className="watch__message">
          <h1>{error}</h1>
          <Link className="btn btn--white" to="/browse">
            Back to browsing
          </Link>
        </div>
      )}

      {title && title.trailerKey && (
        <iframe
          className="watch__player"
          src={`https://www.youtube-nocookie.com/embed/${title.trailerKey}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
          title={`${title.title} trailer`}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
        />
      )}

      {title && !title.trailerKey && (
        <div className="watch__message" style={title.backdropPath ? { backgroundImage: `url(${imageUrl(title.backdropPath, "original")})` } : undefined}>
          <div className="watch__shade" />
          <div className="watch__copy">
            <h1>{title.title}</h1>
            <p>No preview is available for this title yet.</p>
            <Link className="btn btn--white" to="/browse">
              Back to browsing
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Watch;
