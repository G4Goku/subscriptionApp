import React from "react";
import { Outlet } from "react-router-dom";
import { MyListProvider } from "../../context/MyListContext";
import BrowseNav from "../../components/browse/BrowseNav";
import DetailsModal from "../../components/browse/DetailsModal";
import Footer from "../../components/Footer";
import "../../styles/browse.css";

/** Frame of every members-only page: nav, the page, the details modal. */
const BrowseLayout = () => (
  <MyListProvider>
    <div className="browse">
      <BrowseNav />
      <main id="content">
        <Outlet />
      </main>
      <DetailsModal />
      <Footer tone="browse" />
    </div>
  </MyListProvider>
);

export default BrowseLayout;
