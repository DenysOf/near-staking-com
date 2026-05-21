import React from "react";
import { useAdBanner } from "../../../../hooks/useAdBanner";

const ZoneBanner = ({ zoneId, blockId }) => {
  useAdBanner({ zoneId });

  return <div id={blockId} />;
};

export default ZoneBanner;
