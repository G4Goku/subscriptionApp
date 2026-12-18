import React from "react";
import { Link } from "react-router-dom";
import { useMyList } from "../../context/MyListContext";
import TitleCard from "../../components/browse/TitleCard";
import Spinner from "../../components/Spinner";

const MyList = () => {
  const { items, loaded } = useMyList();

  return (
    <div className="page-grid">
      <h1 className="page-grid__title">My List</h1>
      {!loaded && <Spinner label="Loading My List" />}
      {loaded && items.length === 0 && (
        <div className="empty">
          <p>Titles you add to My List appear here, ready for later.</p>
          <Link className="btn btn--white" to="/browse">
            Find something to watch
          </Link>
        </div>
      )}
      {items.length > 0 && (
        <div className="grid">
          {items.map((item) => (
            <TitleCard
              key={`${item.mediaType}-${item.tmdbId}`}
              title={{
                id: item.tmdbId,
                mediaType: item.mediaType,
                title: item.title,
                posterPath: item.posterPath,
                backdropPath: item.backdropPath,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyList;
