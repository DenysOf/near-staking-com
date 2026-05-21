import { Box } from "@material-ui/core";
import React from "react";
import VerifiedProvider from "../VerifiedProvider/VerifiedProvider";
import { Icons } from "../../Icons";

const ValidatorDetails = (props) => {
  const { validator } = props;

  return validator ? (
    <>
      <Box display="flex" sx={{ gap: 8, mt: 1 }}>
        {validator?.isVerified && (
          <VerifiedProvider provider={validator?.provider} />
        )}
        {validator?.details && (
          <>
            {validator?.details?.url && (
              <a
                href={validator.details.url}
                target="_blank"
                rel="noreferrer noopener"
              >
                <Icons.GlobeIcon2SVG />
              </a>
            )}
            {validator?.details?.github && (
              <a
                href={`https://github.com/${validator.details.github}`}
                target="_blank"
                rel="noreferrer noopener"
              >
                <Icons.GithubIconSVG />
              </a>
            )}
            {validator?.details?.email && (
              <a href={`mailto:${validator.details.email}`}>
                <Icons.EnvelopIconSVG />
              </a>
            )}
            {validator?.details?.twitter && (
              <a
                href={`https://twitter.com/${validator.details.twitter}`}
                target="_blank"
                rel="noreferrer noopener"
              >
                <Icons.TwitterIconSVG />
              </a>
            )}
            {validator?.details?.telegram && (
              <a
                href={`https://t.me/${validator.details.telegram}`}
                target="_blank"
                rel="noreferrer noopener"
              >
                <Icons.TelegramIconSVG />
              </a>
            )}
            {validator?.details?.discord && (
              <a
                href={validator.details.discord}
                target="_blank"
                rel="noreferrer noopener"
              >
                <Icons.DiscordIconSVG />
              </a>
            )}
          </>
        )}
      </Box>
    </>
  ) : null;
};

export default ValidatorDetails;
