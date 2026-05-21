import { Box } from "@material-ui/core";
import React from "react";
import VerifiedStakingProvider from "../VerifiedStakingProvider/VerifiedStakingProvider";

const VerifiedProvider = (props) => {
  const { provider } = props;
  return (
    <Box minWidth={43} sx={{ mr: 1 }}>
      {provider && <VerifiedStakingProvider.SmallBadge provider={provider} />}
    </Box>
  );
};

export default VerifiedProvider;
