import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { FiChevronDown, FiSearch, FiX } from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";
import Logo from "../Logo";

const LINKS = [
  { to: "/browse", label: "Home", end: true },
  { to: "/browse/tv", label: "TV Shows" },
  { to: "/browse/movies", label: "Movies" },
  { to: "/my-list", label: "My List" },
];

/** Closes a popover on outside click and Escape. */
const useDismiss = (open, setOpen) => {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);
  return ref;
};

const SearchBox = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const onSearchPage = location.pathname === "/search";
  const [open, setOpen] = useState(onSearchPage);
  const [query, setQuery] = useState(onSearchPage ? searchParams.get("q") ?? "" : "");
  const inputRef = useRef(null);
  const returnTo = useRef("/browse");

  // leaving the results through a nav link resets the box
  useEffect(() => {
    if (onSearchPage) return;
    returnTo.current = location.pathname;
    setQuery("");
    setOpen(false);
  }, [onSearchPage, location.pathname]);

  const update = (value) => {
    setQuery(value);
    if (value.trim()) navigate(`/search?q=${encodeURIComponent(value)}`, { replace: onSearchPage });
    else if (onSearchPage) navigate(returnTo.current, { replace: true });
  };

  const openBox = () => {
    setOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const close = () => {
    setOpen(false);
    if (query) update("");
  };

  return (
    <div className={`search-box${open ? " search-box--open" : ""}`}>
      {open ? (
        <>
          <FiSearch aria-hidden="true" className="search-box__icon" />
          <label htmlFor="title-search" className="visually-hidden">
            Search titles
          </label>
          <input
            id="title-search"
            ref={inputRef}
            type="search"
            placeholder="Titles, people, genres"
            value={query}
            onChange={(event) => update(event.target.value)}
            onKeyDown={(event) => event.key === "Escape" && close()}
            onBlur={() => !query && setOpen(false)}
            autoComplete="off"
          />
          <button type="button" className="icon-button" onClick={close} aria-label="Clear search">
            <FiX aria-hidden="true" />
          </button>
        </>
      ) : (
        <button type="button" className="icon-button" onClick={openBox} aria-label="Search">
          <FiSearch aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

const ProfileMenu = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, setOpen);
  const initial = (user?.userName || "?").trim().charAt(0).toUpperCase();

  return (
    <div className="menu" ref={ref}>
      <button type="button" className="menu__trigger" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span className="avatar" aria-hidden="true">
          {initial}
        </span>
        <span className="visually-hidden">Account menu for {user?.userName}</span>
        <FiChevronDown aria-hidden="true" className={`menu__caret${open ? " menu__caret--open" : ""}`} />
      </button>
      {open && (
        <div className="menu__panel menu__panel--right">
          <p className="menu__who">{user?.userName}</p>
          <Link to="/account" onClick={() => setOpen(false)}>
            Account
          </Link>
          <button
            type="button"
            onClick={() => {
              signOut();
              navigate("/");
            }}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
};

const BrowseNav = () => {
  const [solid, setSolid] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileRef = useDismiss(mobileOpen, setMobileOpen);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  const current = LINKS.find((link) => (link.end ? location.pathname === link.to : location.pathname.startsWith(link.to)));

  return (
    <header className={`browse-nav${solid ? " browse-nav--solid" : ""}`}>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <Logo to="/browse" className="browse-nav__logo" />

      <nav aria-label="Main" className="browse-nav__links">
        {LINKS.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end}>
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="menu browse-nav__mobile" ref={mobileRef}>
        <button type="button" className="menu__trigger" aria-expanded={mobileOpen} onClick={() => setMobileOpen((value) => !value)}>
          {current?.label ?? "Browse"} <FiChevronDown aria-hidden="true" />
        </button>
        {mobileOpen && (
          <nav aria-label="Main" className="menu__panel">
            {LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>

      <div className="browse-nav__tools">
        <SearchBox />
        <ProfileMenu />
      </div>
    </header>
  );
};

export default BrowseNav;
