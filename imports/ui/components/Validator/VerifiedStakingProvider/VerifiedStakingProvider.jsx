import { Box, useTheme } from "@material-ui/core";
import React from "react";

const SmallBadge = (props) => {
  const { provider } = props;
  const style = {
    width: 43,
    height: 16,
    display: "flex",
    ...props?.style,
  };
  const Image = () => {
    return (
      <img
        alt="vsp badge"
        src="vsp-badge-small.svg"
        style={{ objectFit: "cover" }}
      />
    );
  };
  return provider ? (
    <Box sx={style}>
      <a
        href={`https://www.stakingrewards.com/savings/${provider.provider_slug}`}
        alt=""
        target="_blank"
        rel="noreferrer noopener"
      >
        <Image />
      </a>
    </Box>
  ) : null;
};

const Badge = (props) => {
  const theme = useTheme();
  const { provider } = props;

  const style = {
    maxWidth: "sm",
    ...props?.style,
  };

  return provider ? (
    <Box sx={style}>
      <a
        href={`https://www.stakingrewards.com/savings/${provider.provider_slug}`}
        alt=""
        target="_blank"
        rel="noreferrer noopener"
      >
        <img
          alt="vsp badge"
          src={
            theme.palette.type === "dark"
              ? "vsp-badge-dark.png"
              : "vsp-badge-light.png"
          }
          style={{ width: "100%" }}
        />
      </a>
    </Box>
  ) : null;
};

export default VerifiedStakingProvider = {
  Badge,
  SmallBadge,
};
