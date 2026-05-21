import React, { useEffect, useMemo, useState } from "react";
import { Meteor } from "meteor/meteor";
import { useTracker } from "meteor/react-meteor-data";
import { Blocks, ValidatorStats } from "../../api/models";
import Navbar from "./Navbar";
import {
  Link,
  CardContent,
  Typography,
  Box,
  Container,
  Card,
  Grid,
  Paper,
  makeStyles,
  CssBaseline,
  Table,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
} from "@material-ui/core";
import FiberManualRecordIcon from "@material-ui/icons/FiberManualRecord";
import { GridToolbarContainer } from "@material-ui/data-grid";
import { withStyles } from "@material-ui/core/styles";
import { isMobile } from "react-device-detect";
import * as nearApi from "near-api-js";
import { DataGridPro } from "@mui/x-data-grid-pro";
import TopBanner from "../components/Banners/TopBanner";
import VerifiedProvider from "../components/Validator/VerifiedProvider/VerifiedProvider";
import { useValidatorsDetails } from "../../hooks/useValidatorsDetails";

const yoctoNEAR = 1000000000000000000000000;

const useStyles = makeStyles((theme) => ({
  root: {},
  container: {
    backgroundColor:
      theme.palette.type === "light"
        ? theme.palette.grey[600]
        : theme.palette.grey[500],
    marginTop: 25,
  },
  card: {
    width: "100%",
    borderRadius: 25,
  },
  dataGrid: {
    "& .MuiDataGrid-columnsContainer": {
      maxHeight: "fit-content !important",
    },
  },
  totalBlock: {
    display: "flex",
    flexDirection: "row",
    paddingLeft: theme.spacing(2),
    paddingRight: theme.spacing(2),
    alignItems: "center",
    justifyContent: "stretch",
    "@media (max-width: 600px)": {
      flexDirection: "column",
    },
  },
  latestBlock: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: "521px",
    backgroundImage:
      theme.palette.type === "light"
        ? 'url("./light-544.svg")'
        : 'url("./dark-544.svg")',
    backgroundRepeat: "no-repeat",
    backgroundSize: "contain",
    "@media (max-width: 900px)": {
      minWidth: "290px",
      minHeight: "263px",
      backgroundImage:
        theme.palette.type === "light"
          ? 'url("./light-290.svg")'
          : 'url("./dark-290.svg")',
      backgroundRepeat: "no-repeat",
      backgroundSize: "contain",
      "& .MuiBox-root ": {
        alignItems: "center",
      },
    },
  },
  totalRightColumn: {
    display: "flex",
    flexDirection: "row",
    "@media (max-width: 900px)": {
      flexDirection: "column",
    },
  },
  rightColumn: {
    display: "flex",
    flex: "0.5",
    flexDirection: "column",
    flexWrap: "wrap",
    "@media (max-width: 900px)": {
      flex: "1",
    },
  },
  totalMobileGridCell: {
    "@media (max-width: 600px)": {
      alignSelf: "flex-start",
    },
  },
  blockTitle: {
    fontSize: "0.75rem",
    lineHeight: "2rem",
    letterSpacing: ".1rem",
    color: "#5b6a87",
  },
  success: {
    backgroundColor: theme.palette.success.main,
  },
  warning: {
    backgroundColor: theme.palette.warning.main,
  },
  error: {
    backgroundColor: theme.palette.error.main,
  },
  textError: {
    color: "#ff4d4d",
    "& svg": {
      fill: "#ff4d4d",
      fontSize: "1rem",
    },
  },
  textWarning: {
    color: theme.palette.warning.main,
    "& svg": {
      fill: theme.palette.warning.main,
      fontSize: "1rem",
    },
  },
  textSuccess: {
    color: "#5ddca7",
    "& svg": {
      fill: "#5ddca7",
      fontSize: "1rem",
    },
  },
  textContrast: {
    color: theme.palette.primary.contrastText,
  },
  textDefault: {
    color: "inherit",
  },
  grid: {
    marginTop: theme.spacing(3),
  },
  divider: {
    marginBottom: 15,
    marginTop: 10,
  },
  table: {
    width: "100%",
    borderRadius: 12,
  },
  mobileGrid: {
    "@media (max-width: 600px)": {
      display: "flex",
      flexDirection: "row",
      flexWrap: "wrap",
      width: "100%",
    },
  },
  mobileGridCell: {
    "@media (max-width: 600px)": {
      width: "50%",
      minWidth: "50%",
    },
  },
  toolbar: {
    marginBottom: theme.spacing(1),
  },
  button: {
    marginRight: theme.spacing(2),
    padding: isMobile ? theme.spacing(1) : theme.spacing(1, 4),
    fontSize: "16px",
  },
  columnsButton: {
    border: 0,
    color: "#fff",
    "& :hover": {
      color: theme.palette.type === "light" ? "#646464" : "#fff",
    },
    backgroundColor:
      theme.palette.type === "light"
        ? theme.palette.primary.light
        : theme.palette.primary.dark,
  },
  exportButton: {
    border: "1px solid",
    color:
      theme.palette.type === "light"
        ? theme.palette.primary.light
        : theme.palette.primary.dark,
    borderColor:
      theme.palette.type === "light"
        ? theme.palette.primary.light
        : theme.palette.primary.dark,
  },
}));

const useStats = () =>
  useTracker(() => {
    const subscription = Meteor.subscribe("ValidatorStats");
    const stats = ValidatorStats.findOne(
      {},
      { sort: { blockHeight: -1 }, limit: 1 }
    );
    const meteorStatus = Meteor.status();

    return {
      stats: stats,
      isLoading: !subscription.ready(),
      meteorStatus: meteorStatus,
    };
  }, []);

const useBStats = () =>
  useTracker(() => {
    const subscription = Meteor.subscribe("Blocks");
    const bStats = Blocks.find(
      {},
      { sort: { blockHeight: -1 }, limit: 60 }
    ).fetch();
    const meteorStatus = Meteor.status();

    return {
      bStats: bStats,
      isLoading: !subscription.ready(),
      meteorStatus: meteorStatus,
    };
  }, []);

const LoadingData = () => {
  const classes = useStyles();
  return (
    <Grid container className={classes.container}>
      <Grid item md={12}>
        <Card className={classes.card}>
          <CardContent>
            <Typography align="center">
              we are updating the network data, please wait a few minutes...
            </Typography>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
};

const CustomToolbar = (props) => {
  const classes = useStyles();
  return (
    <GridToolbarContainer className={classes.toolbar}>
      {/*
      <Box display="flex" m={1}>
        <GridToolbarColumnsButton variant="outlined" size="small" color="inherit"
                                  className={[classes.columnsButton, classes.button].join(' ')}/>
        <GridToolbarExport variant="outlined" size="small" color="inherit"
                           className={[classes.button, classes.exportButton].join(' ')}/>
      </Box>
      */}
    </GridToolbarContainer>
  );
};

const StatsContainer = () => {
  const navStyle = {
    height: "100%",
    width: "100%",
    paddingBottom: "2rem",
  };

  const { stats, isLoading } = useStats();
  const { bStats, isBLoading } = useBStats();

  const { allValidatorsDetails } = useValidatorsDetails();

  const [validatorsUptime, setValidatorsUptime] = useState({});
  const [numberValidators, setNumberValidators] = useState(0);
  const [totalStake, setTotalStake] = useState(0);
  const [showTable, setShowTable] = useState(false);
  const [datatable, setDatatable] = useState({
    columns: [
      {
        headerName: "Status ",
        field: "status",
        width: 100,
        sortable: false,
        renderCell: (props) => {
          return <>{props.value}</>;
        },
      },
      {
        headerName: "Validator Pool",
        headerClassName: "grid--header",
        field: "validator",
        width: 205,
        attributes: {
          "aria-controls": "DataTable",
          "aria-label": "Validator Pool",
        },
        renderCell: (props) => {
          return (
            <Link
              href={"validator/" + props.value}
              color="inherit"
              style={{ display: "flex", alignItems: "center", gap: 16 }}
            >
              {useMemo(() => {
                return (
                  <VerifiedProvider
                    provider={allValidatorsDetails?.find(
                      (item) => item.account_id === props.value
                    )}
                  />
                );
              }, [allValidatorsDetails, props.value])}
              {props.value}
            </Link>
          );
        },
      },
      {
        headerName: "%",
        headerClassName: "grid--header",
        field: "fees",
        sortable: true,
        width: 70,
      },
      {
        headerName: "Deleg.",
        headerClassName: "grid--header",
        field: "delegators",
        sortable: true,
        type: "number",
        width: 100,
      },
      {
        headerName: "Stake",
        headerClassName: "grid--header",
        field: "stake",
        type: "number",
        sortable: true,
        width: 110,
      },
      {
        headerName: "Block Prod.",
        headerClassName: "grid--header",
        width: 95,
        field: "producedBlocks",
        sortable: true,
      },
      {
        headerName: "Block Exp.",
        headerClassName: "grid--header",
        width: 95,
        field: "expectedBlocks",
        sortable: true,
      },
      {
        headerName: "Curr. Uptime %",
        headerClassName: "grid--header",
        field: "uptime",
        width: 120,
        sortable: true,
      },
      {
        headerName: "Ch. Prd.",
        width: 85,
        field: "producedChunks",
        sortable: true,
      },
      {
        headerName: "Ch. Exp.",
        width: 85,
        field: "expectedChunks",
        sortable: true,
      },
      {
        headerName: "Chunk %",
        field: "uptimeChunks",
        width: 100,
        sortable: true,
      },
      {
        headerName: "En. Prd.",
        width: 85,
        field: "producedEndorsements",
        sortable: true,
      },
      {
        headerName: "En. Exp.",
        width: 85,
        field: "expectedEndorsements",
        sortable: true,
      },
      {
        headerName: "Endorsements %",
        field: "uptimeEndorsements",
        width: 100,
        sortable: true,
      },
      {
        headerName: "Last 7- days uptime %",
        width: 124,
        field: "totalUptime",
        sortable: true,
      },
      {
        headerName: "All time uptime %",
        width: 124,
        field: "totalUptimeAllTime",
        sortable: true,
      },
    ],
  });

  useEffect(() => {
    if (!isLoading && stats) {
      let rows = [];
      let n = 0;
      let t = 0;
      if (validatorsUptime && validatorsUptime.current_validators) {
        updateValidatorsUptime();
      }
      stats.validators.sort((a, b) => {
        const minA = Math.min(
          (a.num_produced_blocks / a.num_expected_blocks) * 100,
          (a.num_produced_chunks / a.num_expected_chunks) * 100,
        );
        const minB = Math.min(
          (b.num_produced_blocks / b.num_expected_blocks) * 100,
          (b.num_produced_chunks / b.num_expected_chunks) * 100,
        );
        return minB - minA;
      });
      stats.validators.map((item, key) => {
        if (item.type.indexOf("current_validators") !== -1) {
          const statusStyle = {
            error: {
              color: "#ff4d4d",
              fill: "#ff4d4d",
              fontSize: "1rem",
            },
            warning: {
              color: "#FFC107",
              fill: "#FFC107",
              fontSize: "1rem",
            },
            success: {
              color: "#5ddca7",
              fill: "#5ddca7",
              fontSize: "1rem",
            },
          };
          let statusColor = "success";
          let statusText = "";
          let blocksUptime =
            (item.num_produced_blocks / item.num_expected_blocks) * 100;
          let chunksUptime =
            (item.num_produced_chunks / item.num_expected_chunks) * 100;
          let endorsementsUptime =
            (item.num_produced_endorsements / item.num_expected_endorsements) * 100;
          let uptime = Math.min(blocksUptime, chunksUptime);
          // if (uptime <= 90) {
          //   statusColor = "warning";
          //   statusText = uptime.toFixed(1) + "% uptime";
          // }
          if (uptime < 70 || endorsementsUptime < 70 && n >= 100) {
            statusColor = "error";
            statusText = uptime.toFixed(1) + "% uptime";
          }

          const temp = {
            id: key,
            status: (
              <Box
                display="flex"
                flexDirection="row"
                alignContent="stretch"
                justifyContent="flex-start"
                flexWrap="wrap"
                style={{
                  fontSize: "0.75rem",
                  lineHeight: "26px",
                  color: statusStyle[statusColor].color,
                }}
              >
                <FiberManualRecordIcon
                  color="inherit"
                  style={{
                    verticalAlign: "middle",
                    ...statusStyle[statusColor],
                  }}
                />
                {statusText}
              </Box>
            ),
            validator: item.account_id,
            fees: +item.pool_fees.toFixed(2),
            delegators: +item.delegatorsCount,
            stake: +item.stake.toFixed(),
            producedBlocks: +item.num_produced_blocks,
            expectedBlocks: +item.num_expected_blocks,
            producedChunks: +item.num_produced_chunks,
            expectedChunks: +item.num_expected_chunks,
            producedEndorsements: +item.num_produced_endorsements,
            expectedEndorsements: +item.num_expected_endorsements,
            uptime: +(
              (item.num_produced_blocks / item.num_expected_blocks) *
              100
            ).toFixed(2),
            uptimeChunks: +(
              (item.num_produced_chunks / item.num_expected_chunks) *
              100
            ).toFixed(2),
            uptimeEndorsements: +(
              (item.num_produced_endorsements / item.num_expected_endorsements) *
              100
            ).toFixed(2),
            totalUptime: +item.validator_total_uptime,
            totalUptimeAllTime: +item.validator_total_uptime_all_time,
          };
          n++;
          t = t + item.stake;
          rows.push(temp);
        }
      });
      setNumberValidators(n);
      setTotalStake(t);
      //console.log('columns', datatable.columns);
      setDatatable({
        columns: datatable.columns,
        rows: rows,
      });
      setShowTable(true);
    }
    return () => {};
  }, [isLoading, stats, validatorsUptime]);

  useEffect(() => {
    const getValidatorsUptime = async () => {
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
            v.num_expected_endorsements = vu.num_expected_endorsements;
            v.num_produced_blocks = vu.num_produced_blocks;
            v.num_produced_chunks = vu.num_produced_chunks;
            v.num_produced_endorsements = vu.num_produced_endorsements;
          }
        }
        for (const vu of validatorsUptime.current_proposals) {
          if (vu.account_id === v.account_id) {
            v.stake = +vu.stake / yoctoNEAR;
          }
        }
      }
    }
  };

  useEffect(() => {
    if (bStats) {
    }
    return () => {};
  }, [isBLoading, bStats]);

  let blockTime = 0;

  if (bStats[0] && bStats[59]) {
    let timeTook = (+bStats[0].timestamp - +bStats[59].timestamp) / 1000000000;
    blockTime = (
      1 /
      ((+bStats[0].blockHeight - +bStats[59].blockHeight) / timeTook)
    ).toFixed(2);
  }

  const StyledTableCell = withStyles((theme) => ({
    head: {
      backgroundColor:
        theme.palette.grey[theme.palette.type === "light" ? 400 : 900],
      color:
        theme.palette.type === "light"
          ? theme.palette.common.black
          : theme.palette.common.white,
    },
    body: {
      fontSize: 14,
    },
  }))(TableCell);

  const StyledTableRow = withStyles((theme) => ({
    root: {
      color:
        theme.palette.type === "light"
          ? theme.palette.common.black
          : theme.palette.common.white,
    },
  }))(TableRow);

  const classes = useStyles();

  const [sortModel, setSortModel] = React.useState([
    {
      field: "uptimeChunks",
      sort: "asc",
    },
  ]);

  return (
    <Container maxWidth="lg" style={navStyle} mt={0}>
      <Grid container className={classes.grid}>
        <Grid item xs={12}>
          <Card className={classes.card} elevation={0}>
            {!isBLoading && bStats[0] ? (
              <CardContent>
                <Box className={classes.totalBlock}>
                  <Box pt={2} pb={2} className={classes.latestBlock}>
                    <Box display="flex" flexDirection="column">
                      <Typography
                        variant="body1"
                        className={classes.blockTitle}
                      >
                        Latest Block
                      </Typography>
                      <Typography variant="h3" className={classes.textContrast}>
                        {bStats[0].blockHeight}
                      </Typography>
                      <Typography
                        variant="body2"
                        className={classes.blockTitle}
                      >
                        updated every 30s
                      </Typography>
                    </Box>
                  </Box>
                  <Box
                    pl={3}
                    display="flex"
                    flex="1"
                    flexDirection="column"
                    style={{ width: "100%" }}
                  >
                    <Box className={classes.totalRightColumn}>
                      <Box
                        className={[
                          classes.totalMobileGridCell,
                          classes.rightColumn,
                        ].join(" ")}
                      >
                        <Typography
                          variant="body2"
                          className={classes.blockTitle}
                        >
                          Total supply
                        </Typography>
                        <Typography variant="h6">
                          Ⓝ
                          <b>
                            {(bStats[0].total_supply / yoctoNEAR)
                              .toFixed(0)
                              .toString()
                              .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                          </b>
                        </Typography>
                      </Box>
                      <Box
                        className={[
                          classes.totalMobileGridCell,
                          classes.rightColumn,
                        ].join(" ")}
                      >
                        {blockTime !== 0 ? (
                          <>
                            <Typography
                              variant="body2"
                              className={classes.blockTitle}
                            >
                              Avg block time (last 60)
                            </Typography>
                            <Typography variant="h6">
                              {" "}
                              <b>{blockTime} sec.</b>
                            </Typography>
                          </>
                        ) : null}
                      </Box>
                    </Box>
                    <Box display="flex" flexDirection="row">
                      <Box className={classes.totalMobileGridCell}>
                        <Typography
                          variant="body2"
                          className={classes.blockTitle}
                        >
                          Signed by
                        </Typography>
                        <Typography variant="h6" title={bStats[0].author}>
                          <b>
                            {bStats[0].author && bStats[0].author.slice(0, 80)}
                            {bStats[0].author &&
                              bStats[0].author.length > 80 + "..."}
                          </b>
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                </Box>
              </CardContent>
            ) : null}
          </Card>
        </Grid>
      </Grid>
      <Grid container className={classes.grid} spacing={1}>
        <Grid item xs={12}>
          <Card className={classes.card} elevation={0}>
            <CardContent>
              <TableContainer
                component={Paper}
                className={classes.table}
                elevation={0}
              >
                <Table responsive="true">
                  <TableBody>
                    <StyledTableRow className={classes.mobileGrid}>
                      <StyledTableCell className={classes.mobileGridCell}>
                        <Typography className={classes.blockTitle}>
                          Current validators
                        </Typography>
                        <Typography variant="h6" color="primary">
                          {numberValidators}
                        </Typography>
                      </StyledTableCell>
                      <StyledTableCell className={classes.mobileGridCell}>
                        <Typography className={classes.blockTitle}>
                          Total stake
                        </Typography>
                        <Typography variant="h6">
                          Ⓝ{" "}
                          {totalStake
                            .toFixed(0)
                            .toString()
                            .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                        </Typography>
                      </StyledTableCell>
                      <StyledTableCell className={classes.mobileGridCell}>
                        <Typography className={classes.blockTitle}>
                          Current seat price
                        </Typography>
                        <Typography variant="h6">
                          {stats && stats.seatPrice
                            ? stats.seatPrice
                                .toFixed(0)
                                .toString()
                                .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                            : null}
                        </Typography>
                      </StyledTableCell>
                      <StyledTableCell className={classes.mobileGridCell}>
                        <Typography className={classes.blockTitle}>
                          Next seat price
                        </Typography>
                        <Typography variant="h6">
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
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      <Grid container className={classes.grid}>
        <Grid item xs={12}>
          <Card className={classes.card} elevation={0}>
            <CardContent>
              <div>
                {!isLoading && stats && showTable ? (
                  <Container maxWidth={false} style={{ width: "100%" }}>
                    <div style={{ display: "flex", height: "100%" }}>
                      <div style={{ flexGrow: 1 }}>
                        <DataGridPro
                          rows={datatable.rows}
                          columns={datatable.columns}
                          autoHeight={true}
                          sortingOrder={["desc", "asc"]}
                          sortModel={sortModel}
                          disableColumnMenu={true}
                          disableColumnResize={true}
                          disableColumnReorder={true}
                          hideFooter={true}
                          hideFooterPagination={true}
                          hideFooterSelectedRowCount={true}
                          disableColumnSelector={true}
                          onSortModelChange={(model) => setSortModel(model)}
                          components={{ Toolbar: CustomToolbar }}
                          className={classes.dataGrid}
                        />
                      </div>
                    </div>
                  </Container>
                ) : null}
              </div>
            </CardContent>
          </Card>
          {!stats ? <LoadingData /> : null}
        </Grid>
      </Grid>
    </Container>
  );
};

const Stats = () => {
  const classes = useStyles();
  return (
    <div className={classes.root}>
      <CssBaseline>
        <Box>
          <Navbar />
          <TopBanner />
          <StatsContainer />
        </Box>
      </CssBaseline>
    </div>
  );
};

export default Stats;
