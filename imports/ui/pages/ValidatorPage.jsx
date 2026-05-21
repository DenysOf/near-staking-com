import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Footer from "./Footer";
import Navbar from "./Navbar";
import {
  Box,
  Chip,
  Container,
  CssBaseline,
  Grid,
  Card,
  CardContent,
  CardHeader,
  Typography,
  Paper,
  useTheme,
  useMediaQuery,
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import { Meteor } from "meteor/meteor";
import { DataGrid } from "@material-ui/data-grid";
import Link from "@material-ui/core/Link";
import * as nearApi from "near-api-js";
import TopBanner from "../components/Banners/TopBanner";
import { useValidatorsDetails } from "../../hooks/useValidatorsDetails";
import VerifiedStakingProvider from "../components/Validator/VerifiedStakingProvider/VerifiedStakingProvider";

const yoctoNEAR = 1000000000000000000000000;
const provider = new nearApi.providers.JsonRpcProvider(
  "https://free.rpc.fastnear.com"
);

const ValidatorContainer = () => {
  const useStyles = makeStyles((theme) => ({
    root: {
      backgroundColor: theme.palette.type === "light" ? "#f5f5f5" : "#0d121e",
      minHeight: "100vh",
    },
    card: {
      width: "100%",
      borderRadius: 25,
      paddingBottom: "10px",
    },
    grid: {
      marginTop: theme.spacing(3),
    },
    success: {
      color: "#4c9c7a",
      background: theme.palette.type === "light" ? "#d8f8ea" : "#2d384b",
      borderRadius: "2px",
      margin: "0 2px",
    },
    warning: {
      backgroundColor: theme.palette.warning.main,
    },
    error: {
      color: "#ff4d4d",
      backgroundColor: theme.palette.type === "light" ? "#ffe1e1" : "#2d384b",
      borderRadius: "2px",
      margin: "0 2px",
    },
    paper: {
      padding: theme.spacing(1),
      textAlign: "left",
      lineHeight: "25px",
      boxShadow: "none",
      borderBottom:
        theme.palette.type === "light"
          ? "1px solid #f5f5f5"
          : "1px solid #0d121e",
      borderRadius: "0px",
    },
  }));
  const theme = useTheme();
  const matches = useMediaQuery(theme.breakpoints.down("sm"));
  const classes = useStyles();
  const navStyle = {
    height: "100%",
    width: "100%",
    paddingTop: "2rem",
    paddingBottom: "2rem",
  };
  const { validatorId } = useParams();
  const [validator, setValidator] = useState({});
  const { allValidatorsDetails } = useValidatorsDetails();

  // const getVerifiedProvider = (validatorId) => {
  //   return allValidatorsDetails.find((item) => item.account_id === validatorId);
  // };

  useEffect(() => {
    const getValidators = async () => {
      try {
        const validators = await provider.validators(null);
        const current_proposal = validators.current_proposals.filter(
          (current_proposals) => {
            return current_proposals.account_id === validatorId;
          }
        )[0];
        const current_validator = validators.current_validators.filter(
          (current_validators) => {
            return current_validators.account_id === validatorId;
          }
        )[0];
        const next_validator = validators.next_validators.filter(
          (next_validators) => {
            return next_validators.account_id === validatorId;
          }
        )[0];
        const prev_epoch_kickout = validators.prev_epoch_kickout.filter(
          (prev_epoch_kickout) => {
            return prev_epoch_kickout.account_id === validatorId;
          }
        )[0];
        const fees = await getRewardFeeFraction(validatorId);
        const fee = (+fees.numerator / +fees.denominator) * 100;
        setValidator({
          fee,
          current_proposal,
          current_validator,
          next_validator,
          prev_epoch_kickout,
          isReady: true,
        });
      } catch (error) {
        console.log(error);
      }
    };
    getValidators().then();
    Meteor.setInterval(getValidators, 60000);
  }, []);

  return (
    <>
      {validator.isReady ? (
        <Container maxWidth="lg" style={navStyle} mt={0}>
          <Typography variant="h4">
            <b>{validatorId}</b>
          </Typography>
          <Grid container className={classes.grid}>
            <Grid item xs={12}>
              <Card className={classes.card} elevation={0}>
                <CardContent>
                  <CardHeader
                    title={
                      <Typography variant="h4">
                        <b>Main Info</b>
                      </Typography>
                    }
                  />
                  <div>
                    <Container maxWidth={false} style={{ width: "100%" }}>
                      <Grid container spacing={0}>
                        <Grid container spacing={0}>
                          <Grid item xs={4}>
                            <Paper className={classes.paper}>Account</Paper>
                          </Grid>
                          <Grid item xs={8}>
                            <Paper className={classes.paper}>
                              {validatorId}
                            </Paper>
                          </Grid>
                        </Grid>
                        <Grid container item spacing={0}>
                          <Grid item xs={4}>
                            <Paper className={classes.paper}>Status</Paper>
                          </Grid>
                          <Grid item xs={8}>
                            <Paper className={classes.paper}>
                              {validator.current_validator ? (
                                <Chip
                                  size="small"
                                  label="Current Validator"
                                  className={classes.success}
                                />
                              ) : null}
                              {validator.current_proposal &&
                              !validator.current_validator &&
                              !validator.next_validator ? (
                                <Chip
                                  size="small"
                                  label="NEW"
                                  className={classes.success}
                                />
                              ) : null}
                              {!validator.current_proposal &&
                              validator.next_validator ? (
                                <Chip
                                  size="small"
                                  label="COMING NEXT EPOCH"
                                  className={classes.success}
                                />
                              ) : null}
                              {validator.prev_epoch_kickout ? (
                                <>
                                  {validator.prev_epoch_kickout.reason
                                    .NotEnoughChunks ? (
                                    <Chip
                                      size="small"
                                      label="KICKOUT: Not Enough Chunks"
                                      className={classes.error}
                                    />
                                  ) : null}
                                  {validator.prev_epoch_kickout.reason
                                    .NotEnoughStake ? (
                                    <Chip
                                      size="small"
                                      label="KICKOUT: Not Enough Stake"
                                      className={classes.error}
                                    />
                                  ) : null}
                                </>
                              ) : null}
                            </Paper>
                          </Grid>
                        </Grid>
                        <Grid container item spacing={0}>
                          <Grid item xs={4}>
                            <Paper className={classes.paper}>Commission</Paper>
                          </Grid>
                          <Grid item xs={8}>
                            <Paper className={classes.paper}>
                              {validator.fee.toFixed(1)}%
                            </Paper>
                          </Grid>
                        </Grid>
                        {validatorId && allValidatorsDetails?.length > 0 && (
                          <Grid
                            container
                            item
                            spacing={0}
                            style={{
                              display: "flex",
                              alignItems: "center",
                            }}
                          >
                            <Grid item xs={4}>
                              <Paper className={classes.paper}>
                                Verified Staking Provider
                              </Paper>
                            </Grid>
                            <Grid item xs={8}>
                              {matches ? (
                                <VerifiedStakingProvider.SmallBadge
                                  provider={
                                    allValidatorsDetails.find(
                                      (vItem) =>
                                        vItem.account_id === validatorId
                                    )?.provider
                                  }
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                  }}
                                />
                              ) : (
                                <VerifiedStakingProvider.Badge
                                  provider={
                                    allValidatorsDetails.find(
                                      (vItem) =>
                                        vItem.account_id === validatorId
                                    )?.provider
                                  }
                                  style={{ maxWidth: 193 }}
                                />
                              )}
                            </Grid>
                          </Grid>
                        )}
                      </Grid>
                    </Container>
                  </div>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
          <Grid container className={classes.grid}>
            <Grid item xs={12}>
              <Card className={classes.card} elevation={0}>
                <CardContent>
                  <CardHeader
                    title={
                      <Typography variant="h4">
                        <b>Stake</b>
                      </Typography>
                    }
                  />
                  <div>
                    <Container maxWidth={false} style={{ width: "100%" }}>
                      <Grid container spacing={1}>
                        <Grid container item spacing={1}>
                          <Grid item xs={4}>
                            <Paper className={classes.paper}>Total Stake</Paper>
                          </Grid>
                          <Grid item xs={8}>
                            <Paper className={classes.paper}>
                              {validator.current_proposal ? (
                                (+validator.current_proposal.stake / yoctoNEAR)
                                  .toFixed(0)
                                  .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                              ) : (
                                <>
                                  {validator.current_validator ? (
                                    (
                                      +validator.current_validator.stake /
                                      yoctoNEAR
                                    )
                                      .toFixed(0)
                                      .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                                  ) : (
                                    <Chip
                                      size="small"
                                      className={classes.success}
                                      label="-"
                                    />
                                  )}
                                </>
                              )}
                            </Paper>
                          </Grid>
                        </Grid>
                      </Grid>
                    </Container>
                  </div>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
          {validator.current_validator ? (
            <Grid container className={classes.grid}>
              <Grid item xs={12}>
                <Card className={classes.card} elevation={0}>
                  <CardContent>
                    <CardHeader
                      title={
                        <Typography variant="h4">
                          <b>Uptime</b>
                        </Typography>
                      }
                    />
                    <div>
                      <Container maxWidth={false} style={{ width: "100%" }}>
                        <Grid container spacing={0}>
                          <Grid container item spacing={0}>
                            <Grid item xs={4}>
                              <Paper className={classes.paper}>Blocks</Paper>
                            </Grid>
                            <Grid container xs={8}>
                              <Paper className={classes.paper}>
                                {validator.current_validator
                                  .num_produced_blocks > 0 ||
                                validator.current_validator
                                  .num_expected_blocks > 0 ? (
                                  <Chip
                                    size="small"
                                    className={classes.success}
                                    style={
                                      (
                                        (validator.current_validator
                                          .num_produced_blocks /
                                          validator.current_validator
                                            .num_expected_blocks) *
                                        100
                                      ).toFixed(1) <= 90
                                        ? (
                                            (validator.current_validator
                                              .num_produced_blocks /
                                              validator.current_validator
                                                .num_expected_blocks) *
                                            100
                                          ).toFixed(1) < 80
                                          ? { color: "#ff4d4d" }
                                          : { color: "#FFC107" }
                                        : { color: "#5ddca7" }
                                    }
                                    label={
                                      (
                                        (validator.current_validator
                                          .num_produced_blocks /
                                          validator.current_validator
                                            .num_expected_blocks) *
                                        100
                                      ).toFixed(1) + "%"
                                    }
                                  />
                                ) : (
                                  <Chip
                                    size="small"
                                    className={classes.success}
                                    label="-"
                                  />
                                )}
                              </Paper>
                              <Paper className={classes.paper}>
                                {
                                  validator.current_validator
                                    .num_produced_blocks
                                }{" "}
                                produced /{" "}
                                {
                                  validator.current_validator
                                    .num_expected_blocks
                                }{" "}
                                expected
                              </Paper>
                            </Grid>
                          </Grid>
                          <Grid container item spacing={0}>
                            <Grid item xs={4}>
                              <Paper className={classes.paper}>Chunks</Paper>
                            </Grid>
                            <Grid container xs={8}>
                              <Paper className={classes.paper}>
                                {validator.current_validator
                                  .num_produced_chunks > 0 ||
                                validator.current_validator
                                  .num_expected_chunks > 0 ? (
                                  <Chip
                                    size="small"
                                    className={classes.success}
                                    style={
                                      (
                                        (validator.current_validator
                                          .num_produced_chunks /
                                          validator.current_validator
                                            .num_expected_chunks) *
                                        100
                                      ).toFixed(1) <= 90
                                        ? (
                                            (validator.current_validator
                                              .num_produced_chunks /
                                              validator.current_validator
                                                .num_expected_chunks) *
                                            100
                                          ).toFixed(1) < 80
                                          ? { color: "#ff4d4d" }
                                          : { color: "#FFC107" }
                                        : { color: "#5ddca7" }
                                    }
                                    label={
                                      (
                                        (validator.current_validator
                                          .num_produced_chunks /
                                          validator.current_validator
                                            .num_expected_chunks) *
                                        100
                                      ).toFixed(1) + "%"
                                    }
                                  />
                                ) : (
                                  <Chip
                                    size="small"
                                    className={classes.success}
                                    label="-"
                                  />
                                )}
                              </Paper>
                              <Paper className={classes.paper}>
                                {
                                  validator.current_validator
                                    .num_produced_chunks
                                }{" "}
                                produced /{" "}
                                {
                                  validator.current_validator
                                    .num_expected_chunks
                                }{" "}
                                expected
                              </Paper>
                            </Grid>
                          </Grid>
                          <Grid container item spacing={0}>
                            <Grid item xs={4}>
                              <Paper className={classes.paper}>Endorsements</Paper>
                            </Grid>
                            <Grid container xs={8}>
                              <Paper className={classes.paper}>
                                {validator.current_validator
                                  .num_produced_endorsements > 0 ||
                                validator.current_validator
                                  .num_expected_endorsements > 0 ? (
                                  <Chip
                                    size="small"
                                    className={classes.success}
                                    style={
                                      (
                                        (validator.current_validator
                                            .num_produced_endorsements /
                                          validator.current_validator
                                            .num_expected_endorsements) *
                                        100
                                      ).toFixed(1) <= 90
                                        ? (
                                          (validator.current_validator
                                              .num_produced_endorsements /
                                            validator.current_validator
                                              .num_expected_endorsements) *
                                          100
                                        ).toFixed(1) < 80
                                          ? { color: "#ff4d4d" }
                                          : { color: "#FFC107" }
                                        : { color: "#5ddca7" }
                                    }
                                    label={
                                      (
                                        (validator.current_validator
                                            .num_produced_endorsements /
                                          validator.current_validator
                                            .num_expected_endorsements) *
                                        100
                                      ).toFixed(1) + "%"
                                    }
                                  />
                                ) : (
                                  <Chip
                                    size="small"
                                    className={classes.success}
                                    label="-"
                                  />
                                )}
                              </Paper>
                              <Paper className={classes.paper}>
                                {
                                  validator.current_validator
                                    .num_produced_endorsements
                                }{" "}
                                produced /{" "}
                                {
                                  validator.current_validator
                                    .num_expected_endorsements
                                }{" "}
                                expected
                              </Paper>
                            </Grid>
                          </Grid>
                        </Grid>
                      </Container>
                    </div>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          ) : null}
          <DelegatorsContainer />
        </Container>
      ) : null}
    </>
  );
};

async function getOnePagePoolDelegators(poolId, fromIndex, limit) {
  const rawResult = await provider.query({
    request_type: "call_function",
    account_id: poolId,
    method_name: "get_accounts",
    args_base64: Buffer.from(
      `{"from_index": ${fromIndex}, "limit": ${limit}}`
    ).toString("base64"),
    finality: "final",
  });
  return JSON.parse(Buffer.from(rawResult.result).toString());
}

async function getPoolDelegators(poolId) {
  try {
    let result = [];
    let fromIndex = 0;
    let limit = 100;
    let delegators = await getOnePagePoolDelegators(poolId, fromIndex, limit);
    while (delegators.length > 0) {
      Array.prototype.push.apply(result, delegators);
      if (delegators.length < limit) {
        break;
      }
      fromIndex += limit;
      delegators = await getOnePagePoolDelegators(poolId, fromIndex, limit);
    }
    return result;
  } catch (e) {
    throw new Error(e.message);
  }
}

async function getRewardFeeFraction(poolId) {
  const rawResult = await provider.query({
    request_type: "call_function",
    account_id: poolId,
    method_name: "get_reward_fee_fraction",
    args_base64: "e30=",
    finality: "final",
  });
  return JSON.parse(Buffer.from(rawResult.result).toString());
}

const DelegatorsContainer = () => {
  const { validatorId } = useParams();
  const [rows, setRows] = useState([]);
  useEffect(async () => {
    const delegators = await getPoolDelegators(validatorId);
    const r = [];
    delegators.map((item, key) => {
      r.push({
        id: key + 1,
        account_id: item.account_id,
        staked_balance: (item.staked_balance / yoctoNEAR).toFixed(0),
        unstaked_balance: (item.unstaked_balance / yoctoNEAR).toFixed(0),
      });
    });
    setRows(r);
  }, []);

  const useStyles = makeStyles((theme) => ({
    card: {
      width: "100%",
      borderRadius: 25,
    },
    grid: {
      marginTop: theme.spacing(3),
    },
    tableCellText: {
      color: theme.palette.table.cell.main,
    },
  }));
  const classes = useStyles();
  const columns = [
    {
      field: "account_id",
      headerName: "Account",
      renderCell: (props) => {
        return (
          <Link className={classes.tableCellText} href={`/user/${props.value}`}>
            {props.value}
          </Link>
        );
      },
      width: 600,
    },
    {
      field: "staked_balance",
      headerName: "Staked Balance",
      renderCell: (params) => {
        const data = params.value.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        return <>{data}</>;
      },
      type: "number",
      width: 200,
    },
    {
      field: "unstaked_balance",
      headerName: "Unstaked Balance",
      renderCell: (params) => {
        const data = params.value.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        return <>{data}</>;
      },
      type: "number",
      width: 200,
    },
  ];

  const [sortModel, setSortModel] = useState([
    {
      field: "staked_balance",
      sort: "desc",
    },
  ]);

  const handleSortChange = (model) => {
    if (JSON.stringify(model) !== JSON.stringify(sortModel)) {
      setSortModel(model);
    }
  };

  return (
    <>
      <Grid container className={classes.grid}>
        <Grid item xs={12}>
          <Card className={classes.card} elevation={0}>
            <CardContent>
              <CardHeader
                title={
                  <Typography variant="h4">
                    <b>Delegators</b>
                  </Typography>
                }
              />
              <div>
                <Container maxWidth={false} style={{ width: "100%" }}>
                  <div style={{ display: "flex", height: "100%" }}>
                    <div style={{ flexGrow: 1 }}>
                      {rows.length > 0 ? (
                        <DataGrid
                          autoHeight={true}
                          sortingOrder={["desc", "asc"]}
                          sortModel={sortModel}
                          onSortModelChange={(model) => handleSortChange(model)}
                          density="compact"
                          rows={rows}
                          columns={columns}
                        />
                      ) : (
                        <Typography
                          align="center"
                          style={{ paddingBottom: "10px" }}
                        >
                          Loading...
                        </Typography>
                      )}
                    </div>
                  </div>
                </Container>
              </div>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  );
};

const ValidatorPage = () => {
  const useStyles = makeStyles((theme) => ({
    root: {
      backgroundColor: theme.palette.type === "light" ? "#f5f5f5" : "#0d121e",
      minHeight: "100vh",
    },
  }));
  const classes = useStyles();

  return (
    <div>
      <div className={classes.root}>
        <CssBaseline>
          <Box>
            <Navbar />
            <TopBanner />
            <ValidatorContainer />
          </Box>
        </CssBaseline>
      </div>
      <Footer />
    </div>
  );
};

export default ValidatorPage;
