import React from "react";
import { Meteor } from "meteor/meteor";
import {
  Box,
  Card,
  CardContent,
  Grid,
  Link,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@material-ui/core";
import ArrowUpwardIcon from "@material-ui/icons/ArrowUpward";
import ArrowDownwardIcon from "@material-ui/icons/ArrowDownward";
import { useEffect, useState } from "react";
import { useMethod } from "../../../utils/use-method";
import ValidatorBlockTable from "./ValidatorBlockTable";
import { withStyles } from "@material-ui/core";
import { useGlobalMutation, useGlobalState } from "../../../container";
import { useStats } from "../../../hooks/useStats";
import { isMobile } from "react-device-detect";
import LoadingData from "../Loader/LoadingData";
import { useStyles } from "../styles/validators-container.styles";

const StyledTableRow = withStyles((theme) => ({
  root: {
    color:
      theme.palette.type === "light"
        ? theme.palette.common.black
        : theme.palette.common.white,
  },
}))(TableRow);

const StyledTableCell = withStyles((theme) => ({
  head: {
    color:
      theme.palette.type === "light"
        ? theme.palette.common.black
        : theme.palette.common.white,
    padding: theme.spacing(2, 3),
    fontSize: "1rem",
  },
  body: {
    fontSize: 14,
  },
}))(TableCell);

const ValidatorsContainer = (props) => {
  const stateCtx = useGlobalState();
  const mutationCtx = useGlobalMutation();
  const { stats } = useStats();
  const [validatorsUptime, setValidatorsUptime] = useState({});
  const [validatorsUptimeReady, setValidatorsUptimeReady] = useState(false);

  const getValidatorDetails = (item) => {
    return props?.allValidatorsDetails?.find(
      (validatorItem) => validatorItem.account_id === item.account_id
    );
  };

  const returnApy = useMethod("returnApy");

  useEffect(() => {
    returnApy
      .call()
      .then((r) => {
        console.log(r);
      })
      .catch((error) => {
        console.log(error);
      });
  }, []);

  let activeValidators = 0;
  let newValidators = 0;
  let newProposals = 0;
  if (stats) {
    for (const item of stats.validators) {
      if (item.type.indexOf("current_validators") !== -1) {
        activeValidators++;
      }
      if (item.type.indexOf("new_validators") !== -1) {
        newValidators++;
      }
      if (item.type.indexOf("new_proposals") !== -1) {
        newProposals++;
      }
    }
  }

  useEffect(() => {
    stateCtx.config.passed = false;
    return () => {};
  }, [stats]);

  useEffect(() => {
    if (stats && validatorsUptime && validatorsUptime.current_validators)
      updateValidatorsUptime();
  }, [stats, validatorsUptime]);

  useEffect(() => {
    const getValidatorsUptime = async () => {
      setValidatorsUptimeReady(false);
      try {
        const provider = new nearApi.providers.JsonRpcProvider(
          "https://free.rpc.fastnear.com"
        );
        const tmpValidators = await provider.validators(null);
        setValidatorsUptime(tmpValidators);
      } catch (error) {
        setValidatorsUptime({});
      }
    };
    getValidatorsUptime().then();
    Meteor.setInterval(getValidatorsUptime, 60000);
  }, []);

  const updateValidatorsUptime = () => {
    for (const v of stats.validators) {
      if (v.type.indexOf("current_validators") !== -1) {
        for (const vu of validatorsUptime.current_validators) {
          if (vu.account_id === v.account_id) {
            v.num_expected_blocks = vu.num_expected_blocks;
            v.num_expected_chunks = vu.num_expected_chunks;
            v.num_produced_blocks = vu.num_produced_blocks;
            v.num_produced_chunks = vu.num_produced_chunks;
          }
        }
        for (const vu of validatorsUptime.current_proposals) {
          if (vu.account_id === v.account_id) {
            v.stake = +vu.stake / yoctoNEAR;
          }
        }
      }
    }
    setValidatorsUptimeReady(true);
    stateCtx.config.passed = false;
  };

  useEffect(() => {
    if (typeof stateCtx.config.isAsc === "undefined") {
      mutationCtx.updateConfig({
        isAsc: false,
        passed: false,
      });
    }
  });

  const handleFeesClick = () => {
    mutationCtx.updateConfig({
      sort: "fees",
      isAsc: !stateCtx.config.isAsc,
      passed: false,
    });
  };

  const handleStakeClick = () => {
    mutationCtx.updateConfig({
      sort: "stake",
      isAsc: !stateCtx.config.isAsc,
      passed: !stateCtx.config.isAsc,
    });
  };

  const classes = useStyles();

  return (
    <Grid container direction="row" className={classes.grid}>
      <Grid item xs={12}>
        <Grid container direction="row" className={classes.grid}>
          <Grid item xs={12}>
            <Card elevation={0} className={classes.card}>
              <CardContent>
                <TableContainer
                  component={Paper}
                  elevation={0}
                  className={classes.table}
                >
                  <Table responsive="true">
                    <TableBody>
                      <StyledTableRow className={classes.mobileGrid}>
                        <StyledTableCell className={classes.mobileGridCell}>
                          <span className={classes.cellTitle}>
                            Current validators
                          </span>
                          <Typography
                            className={classes.tableContrastText}
                            variant="h5"
                          >
                            {stats ? activeValidators : null}
                          </Typography>
                        </StyledTableCell>
                        <StyledTableCell className={classes.mobileGridCell}>
                          <span className={classes.cellTitle}>Total stake</span>
                          <Typography variant="h5">
                            Ⓝ{" "}
                            {stats && stats.totalValidatorsStake
                              ? stats.totalValidatorsStake
                                  .toFixed(0)
                                  .toString()
                                  .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                              : null}
                          </Typography>
                        </StyledTableCell>
                        <StyledTableCell className={classes.mobileGridCell}>
                          <span className={classes.cellTitle}>
                            Last epoch APY
                          </span>
                          <Typography variant="h5">
                            {returnApy.data < 0.2 && returnApy.data > 0.025
                              ? (returnApy.data * 100).toFixed(2) + "%"
                              : "N/A"}
                          </Typography>
                          {/*<Typography variant="h5">our
                                      pool: {returnApy.data < 0.15 && returnApy.data > 0.8 ? (returnApy.data * 100 - (returnApy.data * 5)).toFixed(2) + "%" : null}
                                    </Typography>*/}
                        </StyledTableCell>
                        <StyledTableCell className={classes.mobileGridCell}>
                          <span className={classes.cellTitle}>
                            Current seat price
                          </span>
                          <Typography variant="h5">
                            {stats && stats.seatPrice
                              ? stats.seatPrice
                                  .toFixed(0)
                                  .toString()
                                  .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                              : null}
                          </Typography>
                        </StyledTableCell>
                        <StyledTableCell className={classes.mobileGridCell}>
                          <span className={classes.cellTitle}>
                            Next seat price
                          </span>
                          <Typography variant="h5">
                            {stats && stats.seatPriceNext
                              ? stats.seatPriceNext
                                  .toFixed(0)
                                  .toString()
                                  .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                              : null}
                          </Typography>
                        </StyledTableCell>
                      </StyledTableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
                {/*
                          {newValidators > 0 ?
                            <Box>Upcoming validators: {newValidators}</Box>
                            : null
                          }
                          {newProposals > 0 ?
                            <Box>New proposals: {newProposals}</Box>
                            : null
                          }*/}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
        <Grid container className={classes.grid}>
          <Grid item xs={12}>
            <Card className={classes.card} elevation={0}>
              <CardContent>
                <TableContainer
                  component={Paper}
                  elevation={0}
                  className={classes.table && classes.grid}
                >
                  <Table responsive="true" size="small">
                    <TableHead>
                      <StyledTableRow>
                        <StyledTableCell>
                          <Box>Validator</Box>
                        </StyledTableCell>
                        {!isMobile && (
                          <>
                            <StyledTableCell>
                              <Link
                                underline="none"
                                color="inherit"
                                component="button"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 6,
                                }}
                                onClick={handleFeesClick}
                              >
                                <Typography>Fee</Typography>
                                {stateCtx.config.sort === "fees" &&
                                stateCtx.config.isAsc ? (
                                  <ArrowUpwardIcon
                                    style={{ verticalAlign: "inherit" }}
                                    fontSize="small"
                                    color={
                                      stateCtx.config.sort === "fees"
                                        ? "primary"
                                        : "disabled"
                                    }
                                  />
                                ) : (
                                  <ArrowDownwardIcon
                                    style={{ verticalAlign: "inherit" }}
                                    fontSize="small"
                                    color={
                                      stateCtx.config.sort === "fees"
                                        ? "primary"
                                        : "disabled"
                                    }
                                  />
                                )}
                              </Link>
                            </StyledTableCell>
                            <StyledTableCell>
                              <Link
                                underline="none"
                                color="inherit"
                                component="button"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 6,
                                }}
                                onClick={handleStakeClick}
                              >
                                <Typography>Stake</Typography>
                                {stateCtx.config.sort === "stake" &&
                                stateCtx.config.isAsc ? (
                                  <ArrowUpwardIcon
                                    style={{ verticalAlign: "inherit" }}
                                    fontSize="small"
                                    color={
                                      stateCtx.config.sort === "stake"
                                        ? "primary"
                                        : "disabled"
                                    }
                                  />
                                ) : (
                                  <ArrowDownwardIcon
                                    style={{ verticalAlign: "inherit" }}
                                    fontSize="small"
                                    color={
                                      stateCtx.config.sort === "stake"
                                        ? "primary"
                                        : "disabled"
                                    }
                                  />
                                )}
                              </Link>
                            </StyledTableCell>
                            <StyledTableCell>
                              <Box>Stake change</Box>
                            </StyledTableCell>
                            <StyledTableCell>
                              <Box>Deleg.</Box>
                            </StyledTableCell>
                            <StyledTableCell>
                              <Box>Cumulative stake</Box>
                            </StyledTableCell>
                          </>
                        )}
                      </StyledTableRow>
                    </TableHead>
                    <TableBody>
                      {stats && stateCtx.config.sort === "fees"
                        ? stats.validators
                            .sort(
                              (a, b) =>
                                (a.pool_fees >= b.pool_fees ? 1 : -1) *
                                (stateCtx.config.isAsc ? -1 : 1)
                            )
                            .map((item, key) => (
                              <ValidatorBlockTable
                                validatorsDetails={getValidatorDetails(item)}
                                data={item}
                                key={key}
                                totalValidatorsStake={
                                  stats.totalValidatorsStake
                                }
                                totalVotes={stats.totalVotes}
                                seatPrice={stats.seatPrice}
                                seatPriceNext={stats.seatPriceNext}
                                seatPriceProposals={stats.seatPriceProposals}
                                sort="fees"
                              />
                            ))
                        : null}
                      {stats && stateCtx.config.sort === "stake"
                        ? stats.validators
                            .sort(
                              (c, d) =>
                                (d.stake > c.stake ? 1 : -1) *
                                (stateCtx.config.isAsc ? -1 : 1)
                            )
                            .map((item, key) => (
                              <ValidatorBlockTable
                                validatorsDetails={getValidatorDetails(item)}
                                data={item}
                                key={key}
                                totalValidatorsStake={
                                  stats.totalValidatorsStake
                                }
                                totalVotes={stats.totalVotes}
                                seatPrice={stats.seatPrice}
                                seatPriceNext={stats.seatPriceNext}
                                seatPriceProposals={stats.seatPriceProposals}
                                sort="stake"
                                isAsc={stateCtx.config.isAsc}
                              />
                            ))
                        : null}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
        {!stats ? <LoadingData /> : null}
      </Grid>
    </Grid>
  );
};

export default ValidatorsContainer;
