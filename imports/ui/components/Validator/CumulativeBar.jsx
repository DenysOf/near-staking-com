import React from "react";
import { isMobile } from "react-device-detect";
import { useStyles } from "../styles/cumulative-bar.styles";

const CumulativeBar = (props) => {
  const { stake, cumulativeStake, declined } = props;

  const classes = useStyles({ declined });

  const cumulativeStakeWidth = cumulativeStake ? cumulativeStake + "%" : "0%";
  const stakeWidth = stake ? stake + "%" : "0%";

  return (
    <div
      className={[Array.from(isMobile ? [classes.chartContainer] : [])].join(
        " "
      )}
    >
      {isMobile && (
        <div
          className={[classes.mobileViewStakeNumber, classes.stakeNumber].join(
            " "
          )}
        >
          <span>{cumulativeStake}%</span>
        </div>
      )}
      <div
        className={[
          classes.bar,
          ...Array.from(isMobile ? [classes.mobileViewBar] : []),
        ].join(" ")}
      >
        <div className={classes.cellWrapper}>
          <div
            className={classes.chart}
            style={{
              opacity: "0.2",
              width: cumulativeStakeWidth,
              minWidth: 1,
            }}
          />
          <div
            className={classes.chart}
            style={{ opacity: "0.9", width: stakeWidth, minWidth: 1 }}
          />
        </div>

        {!isMobile && (
          <div className={classes.stakeNumber}>
            <span>{cumulativeStake}%</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default CumulativeBar;
