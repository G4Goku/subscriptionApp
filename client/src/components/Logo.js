import React from "react";
import { Link } from "react-router-dom";

export const LOGO_SRC = "https://raw.githubusercontent.com/thatanjan/netflix-clone-yt/youtube/media/netflix.svg";

const Logo = ({ to = "/", className = "" }) => (
  <Link to={to} className={`logo ${className}`} aria-label="Home">
    <img src={LOGO_SRC} alt="Netflix" />
  </Link>
);

export default Logo;
