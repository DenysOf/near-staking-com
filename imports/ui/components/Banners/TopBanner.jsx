import React from "react";
import { Container, Box, useMediaQuery } from "@material-ui/core";
import ZoneBanner from "./ZoneBanner/ZoneBanner";

const TopBanner = () => {
  const show = false; // Hide Banner;
  const isMobileMatch = useMediaQuery((theme) => theme.breakpoints.down("md"));

  return show ? (
    <Container maxWidth="lg">
      <Box display="flex" justifyContent="center" mt={3}>
        {!isMobileMatch ? (
          <ZoneBanner zoneId={9} blockId="ad-desktop-1" />
        ) : (
          <ZoneBanner zoneId={10} blockId="ad-mobile-1" />
        )}
      </Box>
    </Container>
  ) : null;
};

export default TopBanner;
