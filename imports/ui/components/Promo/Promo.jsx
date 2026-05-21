import {
  Box,
  Card,
  CardContent,
  CardHeader,
  CssBaseline,
  Grid,
  LinearProgress,
  makeStyles,
  Typography,
  withStyles,
} from "@material-ui/core";
import React from "react";
import { isMobile } from "react-device-detect";
import { useGlobalState } from "../../../container";
import { useBStats } from "../../../hooks/useBStats";
import { useStyles } from "../styles/promo.styles";

const Promo = () => {
  const stateCtx = useGlobalState();
  const { bStats, isBLoading } = useBStats();
  let epochProgress = 0;
  let epochTimeProgress = 0;
  let prevEpochTime = 0;
  let nextEpochTime = 0;
  let thisEpochTime = 0;
  if (!isBLoading && bStats) {
    epochProgress =
      ((+bStats.blockHeight - +bStats.epochBlockHeight) /
        (+bStats.epochBlockHeight - +bStats.prevEpochBlockHeight)) *
      100;
    epochTimeProgress =
      (+bStats.timestamp - +bStats.epoch_timestamp) / 1000000000 / 60;
    prevEpochTime =
      (+bStats.epoch_timestamp - +bStats.prev_epoch_timestamp) /
      1000000000 /
      60;
    thisEpochTime = (epochTimeProgress * 100) / epochProgress;
    nextEpochTime = thisEpochTime - epochTimeProgress;
  }
  //console.log((epochTimeProgress * 100 / epochProgress));
  const CustomLinearProgress = withStyles((theme) => ({
    root: {
      height: 20,
      borderRadius: 15,
      "&::before": {
        content: '""',
        display: "block",
        height: 60,
        marginTop: -60,
      },
    },
    colorPrimary: {
      backgroundColor:
        theme.palette.grey[theme.palette.type === "light" ? 200 : 700],
    },
    bar: {
      backgroundColor:
        theme.palette.type === "light"
          ? theme.palette.primary.light
          : theme.palette.primary.dark,
      borderRadius: "0 15px 15px 0",
    },
  }))(LinearProgress);

  const classes = useStyles();

  return (
    <div>
      <CssBaseline>
        <Grid container direction="row" spacing={3}>
          <Grid item xs>
            <Card elevation={0} className={classes.card}>
              <CardContent>
                <CardHeader
                  title={
                    <Typography
                      variant="subtitle2"
                      component="div"
                      align="left"
                      className={classes.gridTitle}
                    >
                      <Box
                        display="flex"
                        flexDirection="row"
                        flexWrap="wrap"
                        width="100%"
                      >
                        <Box className={classes.gridTitleBox}>
                          <span className={classes.gridTitleBoxItem}>
                            Epoch Elapsed Time
                          </span>
                          <span className={classes.times}>
                            {`${(epochTimeProgress / 60) ^ 0}`}
                            <span className={classes.timeLetter}>h</span>
                            {(epochTimeProgress % 60).toFixed(0)}
                            <span className={classes.timeLetter}>m</span>
                          </span>{" "}
                        </Box>
                        <Box className={classes.gridTitleBox}>
                          <span className={classes.gridTitleBoxItem}>
                            Prev. Epoch Time
                          </span>{" "}
                          <span className={classes.times}>
                            {`${(prevEpochTime / 60) ^ 0}`}
                            <span className={classes.timeLetter}>h</span>
                            {(prevEpochTime % 60).toFixed(0)}
                            <span className={classes.timeLetter}>m</span>
                          </span>{" "}
                        </Box>
                        <Box className={classes.gridTitleBox}>
                          <span className={classes.gridTitleBoxItem}>ETA</span>{" "}
                          <span className={classes.times}>
                            {`${(nextEpochTime / 60) ^ 0}`}
                            <span className={classes.timeLetter}>h</span>
                            {(nextEpochTime % 60).toFixed(0)}
                            <span className={classes.timeLetter}>m</span>
                          </span>{" "}
                        </Box>
                      </Box>
                      {!isMobile && (
                        <Box minWidth={35} className={classes.percentage}>
                          {epochProgress.toFixed(2)}%
                        </Box>
                      )}
                    </Typography>
                  }
                />
                <Box display="flex" pl={3} pr={3} alignItems="center">
                  <Box width="100%">
                    <CustomLinearProgress
                      variant="determinate"
                      value={+epochProgress?.toFixed(2)}
                    />
                    <div className={classes.scale} />
                    <div className={classes.scale} />
                    <div className={classes.scale} />
                  </Box>
                </Box>
                {isMobile && (
                  <Box minWidth={35} className={classes.percentage}>
                    {epochProgress.toFixed(2)}%
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </CssBaseline>
    </div>
  );
};

export default Promo;
