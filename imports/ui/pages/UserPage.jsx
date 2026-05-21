import React, { useEffect, useState } from "react";
import { useGlobalMutation, useGlobalState } from "/imports/container";
import { useTracker } from "meteor/react-meteor-data";
import { useParams } from "react-router-dom";
import { Decimal } from "decimal.js";
import Footer from "./Footer";
import Navbar from "./Navbar";
import Truncate from "react-truncate";
import { convertDelegatorsToRows } from "../../utils/convert-delegators-to-rows";
import {
  DelegatorsAggregationMonth,
  DelegatorsAggregationMonthSummary,
  DelegatorsAggregationYear,
  DelegatorsAggregationYearSummary,
  DelegatorsPage,
  DelegatorTotals,
  // LastFarms,
  ValidatorPools,
} from "../../api/models";
import { Meteor } from "meteor/meteor";
import { Tracker } from "meteor/tracker";
import { ReactiveDict } from "meteor/reactive-dict";
import { Session } from "meteor/session";
import { sha256 } from "js-sha256";
import { Buffer } from "buffer";
import { isFirefox } from "react-device-detect";
import DateFnsAdapter from "@material-ui/pickers/adapter/date-fns";
import {
  StaticDateRangePicker,
  DateRangeDelimiter,
  LocalizationProvider,
} from "@material-ui/pickers";
import * as nearApi from "near-api-js";
// import { PublicKey } from "near-api-js/lib/utils";
import Loading from "./Loading";
import {
  useMediaQuery,
  Button,
  CardContent,
  CardHeader,
  Typography,
  Box,
  Container,
  Dialog,
  Card,
  CardActions,
  Grid,
  Popper,
  Grow,
  ClickAwayListener,
  Chip,
  TableCell,
  Link,
  IconButton,
  Switch,
  Tab,
  Tabs,
  CssBaseline,
  Divider,
  MenuItem,
  TextField,
  Select,
  Paper,
  TableContainer,
  Table,
  TableBody,
  TableRow,
  FormGroup,
} from "@material-ui/core";
import Alert from "@material-ui/lab/Alert";
import {
  DataGrid,
  GridToolbarContainer,
  GridToolbarColumnsButton,
  GridPanelWrapper,
  GridPanel,
  GridFooterContainer,
  GridPagination,
} from "@material-ui/data-grid";
import { makeStyles, withStyles, useTheme } from "@material-ui/core/styles";
import FormControlLabel from "@material-ui/core/FormControlLabel";
import AccountTreeIcon from "@material-ui/icons/AccountTree";
import KeyboardArrowDownIcon from "@material-ui/icons/KeyboardArrowDown";
import ArrowRightAltIcon from "@material-ui/icons/ArrowRightAlt";
import ExpandMoreIcon from "@material-ui/icons/ExpandMore";
import ExpandLessIcon from "@material-ui/icons/ExpandLess";
import FilterNoneIcon from "@material-ui/icons/FilterNone";
import * as Papa from "papaparse";
// import PropTypes from "prop-types";
import { CopyToClipboard } from "react-copy-to-clipboard";
import { dateUtils } from "../../utils/dateUtils";
import ConnectWallet from "../components/ConnectWallet/ConnectWallet";
import DialogContent from "@material-ui/core/DialogContent";
import DialogContentText from "@material-ui/core/DialogContentText";
import TabPanel from "../components/TabPanel/TabPanel";
import("buffer").then(({ Buffer }) => {
  global.Buffer = Buffer;
});
import moment from "moment";
import TopBanner from "../components/Banners/TopBanner";
const dateFormat = require("dateformat");

const accountToLockup = (accountId) => {
  return sha256(Buffer.from(accountId)).toString("hex").slice(0, 40);
};

// const STORAGE_DEPOSIT_GAS = new Decimal(30).times(10 ** 12).toFixed(); // 30 TeraGas
// const FARMING_CLAIM_GAS = new Decimal(150).times(10 ** 12).toFixed(); // 150 TeraGas
// const FARMING_CLAIM_YOCTO = "1";

const provider = new nearApi.providers.JsonRpcProvider(
  "https://free.rpc.fastnear.com"
);
const connection = new nearApi.Connection("mainnet", provider, {});

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    zIndex: "9999",
  },
  homeView: {
    height: "100% !Important",
  },
  paper: {
    marginRight: theme.spacing(2),
  },
  button: {
    marginRight: theme.spacing(2),
    padding: theme.spacing(1, 4),
    [theme.breakpoints.down("md")]: {
      padding: theme.spacing(1),
    },
    fontSize: "16px",
  },
  columnsButton: {
    padding: "8px 25px",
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
  secondButton: {
    padding: "8px 25px",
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
  aggregateButton: {
    marginRight: 0,
  },
  card: {
    width: "100%",
    borderRadius: 16,
  },
  grid: {
    marginTop: 15,
    marginBottom: 25,
    "& .MuiGrid-item .MuiPaper-root .MuiGrid-root .MuiTableContainer-root": {
      background: theme.palette.type === "light" ? "#f5f5f5" : "#202839",
    },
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
  divider: {
    marginBottom: 15,
    marginTop: 10,
  },
  table: {
    width: "100%",
  },
  tableCellText: {
    color: theme.palette.table.cell.main,
  },
  cellTitle: {
    fontSize: "0.75rem",
    lineHeight: "2rem",
    letterSpacing: ".1rem",
    color: theme.palette.table.cell.main,
  },
  tableContrastText: {
    color: theme.palette.primary.contrastText,
  },
  wordWrap: {
    wordWrap: "break-word",
  },
  alert: {
    padding: theme.spacing(2),
    borderRadius: 8,
    backgroundColor: theme.palette.type === "light" ? "#2050E9" : "#28A6ED",
    color: "#fff",
    "& a": {
      color: theme.palette.type === "light" ? "#FF891D" : "#92A4C5",
    },
  },
}));

async function accountExists(accountId) {
  try {
    return new Promise((resolve, reject) =>
      Meteor.call("isAccountExist", accountId, (error, result) => {
        if (error) return reject(error);
        resolve(Boolean(result));
      })
    );
  } catch (error) {
    return Promise.resolve(false);
  }
}

async function getAccountInfo(accountId) {
  try {
    return new Promise((resolve, reject) =>
      Meteor.call("getAccountInfo", accountId, (error, result) => {
        if (error) return reject(error);
        resolve(result);
      })
    );
  } catch (error) {
    return Promise.resolve(null);
  }
}

const TableRows = (params) => {
  const stateCtx = useGlobalState();
  const [exportInProgress, setExportInProgress] = React.useState(false);
  const [loadingRows, setLoadingRows] = React.useState(false);
  const [loadingYearRows, setLoadingYearRows] = React.useState(false);
  const [loadingMonthRows, setLoadingMonthRows] = React.useState(false);
  const [rows, setRows] = React.useState([]);

  const [summary, setSummary] = React.useState({
    rewards: new Decimal(0).toFixed(2),
    staked: new Decimal(0).toFixed(2),
    unStaked: new Decimal(0).toFixed(2),
    withdrawn: new Decimal(0).toFixed(2),
    rowCount: null,
  });

  const [checkedYear, setCheckedYear] = React.useState(false);
  const [checkedMonth, setCheckedMonth] = React.useState(false);
  useEffect(() => {
    setCheckedYear(Session.get("checkedYear"));
    return () => {};
  }, [Session.get("checkedYear")]);
  useEffect(() => {
    setCheckedMonth(Session.get("checkedMonth"));
    return () => {};
  }, [Session.get("checkedMonth")]);

  const [sortModel, setSortModel] = React.useState([
    {
      field: "epoch",
      sort: "desc",
    },
  ]);
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(100);

  const [datatableColumns] = React.useState([
    {
      headerName: "Epoch",
      field: "epoch",
      sortable: true,
      width: 100,
      filterable: false,
      renderCell: (props) => {
        return (
          <div className={classes.tableCellText}>
            {props.value !== 0 ? props.value : null}
          </div>
        );
      },
    },
    {
      headerName: "Date",
      field: "epochDate",
      width: 135,
      sortable: false,
      filterable: false,
    },
    {
      headerName: "Account",
      field: "account",
      sortable: false,
    },
    {
      headerName: "Operation",
      field: "transaction",
      sortable: false,
      width: 139,
      renderCell: (props) => {
        return (
          <>
            {props.value
              ? props.value.map((item, key) => (
                  <Box key={"cellKey-" + key} display="flex">
                    {item}
                  </Box>
                ))
              : null}
          </>
        );
      },
    },
    {
      headerName: "Amount",
      field: "transactionAmount",
      sortable: false,
      minWidth: 120,
      flex: 1,
      renderCell: (props) => {
        return (
          <>
            {props.value
              ? props.value.map((item, key) => (
                  <Box
                    className={classes.tableCellText}
                    display="flex"
                    alignItems="center"
                    key={"cellKey-" + key}
                  >
                    {item}
                  </Box>
                ))
              : null}
          </>
        );
      },
    },
    {
      headerName: "Staked Balance",
      field: "stakedBalance",
      sortable: false,
    },
    {
      headerName: "Rewards Ⓝ",
      field: "rewards",
      sortable: false,
    },
    {
      headerName: "Rate NEAR/ " + stateCtx.config.currency.toUpperCase(),
      field: "exchangeRate",
      width: 95,
      sortable: false,
    },
    {
      headerName: "Rewards in " + stateCtx.config.currency.toUpperCase(),
      field: "rewardsFiat",
      sortable: false,
    },
    {
      headerName: "Unstaked Balance",
      field: "unstakedBalance",
      sortable: false,
    },
    {
      headerName: "Can Withdraw",
      field: "canWithdraw",
      sortable: false,
    },
  ]);

  const groupedColumns = [
    {
      headerName: "Total rewards earned",
      field: "rewards",
      sortable: false,
      width: 140,
    },
    {
      headerName: "Total unstaked",
      field: "unStaked",
      sortable: false,
      width: 140,
    },
    {
      headerName: "Total staked",
      field: "staked",
      sortable: false,
      width: 140,
    },
    {
      headerName: "Total withdrawn",
      field: "withdrawn",
      sortable: false,
      width: 140,
    },
    {
      headerName: "Total epochs",
      field: "rowCount",
      sortable: false,
      width: 140,
    },
  ];

  const [datatableYearGroupedColumns] = React.useState([
    {
      headerName: "Year",
      field: "year",
      sortable: true,
      width: 140,
    },
    ...groupedColumns,
  ]);

  const [datatableMonthGroupedColumns] = React.useState([
    {
      headerName: "Year",
      field: "year",
      sortable: false,
      width: 140,
    },
    {
      headerName: "Month",
      field: "month",
      sortable: true,
      width: 140,
    },
    ...groupedColumns,
  ]);

  const [datatableYearGroupedRows, setDatatableYearGroupedRows] =
    React.useState([]);
  const [datatableMonthGroupedRows, setDatatableMonthGroupedRows] =
    React.useState([]);
  const [datatableYearSortModel, setDatatableYearSortModel] = React.useState([
    {
      field: "year",
      sort: "desc",
    },
  ]);
  const [datatableMonthSortModel, setDatatableMonthSortModel] = React.useState([
    {
      field: "month",
      sort: "desc",
    },
  ]);
  const [datatableYearPage, setDatatableYearPage] = React.useState(0);
  const [datatableMonthPage, setDatatableMonthPage] = React.useState(0);
  const [datatableYearPageSize, setDatatableYearPageSize] = React.useState(100);
  const [datatableMonthPageSize, setDatatableMonthPageSize] =
    React.useState(100);
  const [datatableYearRowCount, setDatatableYearRowCount] =
    React.useState(null);
  const [datatableMonthRowCount, setDatatableMonthRowCount] =
    React.useState(null);
  const [delegatorsPage, setDelegatorsPage] = React.useState([]);

  const IconExport = () => {
    return (
      <span className="MuiButton-startIcon MuiButton-iconSizeSmall">
        <svg
          className="MuiSvgIcon-root"
          focusable="false"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M19 12v7H5v-7H3v7c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2v-7h-2zm-6 .67l2.59-2.58L17 11.5l-5 5-5-5 1.41-1.41L11 12.67V3h2z"></path>
        </svg>
      </span>
    );
  };
  const CustomToolbar = (props) => {
    const classes = useStyles();
    return (
      <GridToolbarContainer>
        <Box display="flex" flexDirection="row" flexWrap="wrap" m={1}>
          <GridToolbarColumnsButton
            variant="outlined"
            size="small"
            color="inherit"
            className={[classes.columnsButton, classes.button].join(" ")}
          />
          <Button
            variant="outlined"
            size="small"
            color="inherit"
            className={[classes.button, classes.secondButton].join(" ")}
            onClick={handleExportCsv}
          >
            <IconExport />
            Export
          </Button>
          <AggregateForm {...props} />
        </Box>
      </GridToolbarContainer>
    );
  };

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

  const ColumnsSummary = (props) => {
    const getColWidth = (col) => {
      let width = null;
      if (props.colWidth.length > 0) {
        for (const item of props.colWidth) {
          if (item.field === col.field) {
            width = item.width;
          }
        }
      }
      return width;
    };
    return (
      <>
        {props.columns.length > 0
          ? props.columns.map((col, key) => (
              <StyledTableCell
                component="div"
                style={{
                  width: props.colWidth.length > 0 ? getColWidth(col) : 0,
                  lineHeight: "initial",
                  fontWeight: "bold",
                }}
                value={props.summary[col.field]}
                key={"styledTabCellKey-" + key}
                colIndex={key}
                cellMode="view"
                field={col.field}
              >
                {props.summary[col.field]}
              </StyledTableCell>
            ))
          : null}
      </>
    );
  };

  const CustomFooter = (props) => {
    let colWidth = [];
    if (props && props.colHeaders.current) {
      const nodeList = props.colHeaders.current.querySelectorAll(
        ".MuiDataGrid-columnHeader"
      );
      for (const el of nodeList) {
        colWidth.push({ field: el.dataset.field, width: el.offsetWidth });
      }
    }

    const Summary = () => {
      return (
        <>
          <Box flexShrink="0" flexGrow="1">
            <ColumnsSummary
              columns={props.columns}
              colWidth={colWidth}
              summary={props.summary}
            />
          </Box>
        </>
      );
    };

    return (
      <>
        <Box style={{ width: "100%" }}>
          <div style={{ display: "flex", height: "100%" }}>
            <div style={{ flexGrow: 1, overflow: "hidden" }}>
              <Box display="flex" className="MuiDataGrid-summary-renderingZone">
                <Summary
                  columns={props.columns}
                  colWidth={colWidth}
                  summary={props.summary}
                />
              </Box>
            </div>
          </div>
        </Box>
        <GridFooterContainer>
          <GridPagination />
        </GridFooterContainer>
      </>
    );
  };

  const AggregateForm = () => {
    const [open, setOpen] = React.useState(false);

    const toggleChecked = (event) => {
      Session.set(`checked${event.target.name}`, event.target.checked);
      switch (event.target.name) {
        case "Year":
          if (!event.target.checked) {
            clearAggregation();
            break;
          }
          setCheckedYear(true);
          break;
        case "Month":
          setCheckedMonth(event.target.checked);
          break;
      }
    };

    const anchorRef = React.useRef(null);

    const handleToggle = () => {
      setOpen((prevOpen) => !prevOpen);
    };

    const handleClose = (event) => {
      if (anchorRef.current && anchorRef.current.contains(event.target)) {
        return;
      }
      setOpen(false);
    };

    // return focus to the button when we transitioned from !open -> open
    const prevOpen = React.useRef(open);
    React.useEffect(() => {
      if (prevOpen.current === true && open === false) {
        anchorRef.current.focus();
      }
      prevOpen.current = open;
    }, [open]);

    const clearAggregation = () => {
      Session.set("checkedYear", false);
      Session.set("checkedMonth", false);
      setCheckedYear(false);
      setCheckedMonth(false);
    };

    return (
      <div>
        <Button
          variant="outlined"
          size="small"
          color="inherit"
          className={[
            classes.button,
            classes.secondButton,
            classes.aggregateButton,
          ].join(" ")}
          startIcon={<AccountTreeIcon />}
          ref={anchorRef}
          aria-haspopup="true"
          onClick={handleToggle}
        >
          Aggregate
        </Button>
        <Popper
          style={{ zIndex: "9999" }}
          open={open}
          anchorEl={anchorRef.current}
          role={undefined}
          transition
          disablePortal
        >
          {({ TransitionProps, placement }) => (
            <Grow
              {...TransitionProps}
              style={{
                transformOrigin:
                  placement === "bottom" ? "center top" : "center bottom",
                zIndex: "9999",
              }}
            >
              <Box
                elevation={0}
                style={{ minWidth: "300px", maxHeight: "450px" }}
              >
                <Box p={1}>
                  <GridPanelWrapper>
                    <ClickAwayListener onClickAway={handleClose}>
                      <GridPanel open={open}>
                        <Card style={{ minWidth: "300px", maxHeight: "450px" }}>
                          <CardContent>
                            <FormGroup row>
                              <Box
                                p={2}
                                display="flex"
                                justifyContent="center"
                                flexDirection="column"
                              >
                                <FormControlLabel
                                  control={
                                    <Switch
                                      size="small"
                                      checked={checkedYear}
                                      onChange={toggleChecked}
                                      name="Year"
                                      color="primary"
                                    />
                                  }
                                  label="By Year"
                                />
                                <FormControlLabel
                                  control={
                                    <Switch
                                      size="small"
                                      checked={checkedMonth}
                                      onChange={toggleChecked}
                                      name="Month"
                                      disabled={!checkedYear}
                                      color="primary"
                                    />
                                  }
                                  label="By Month"
                                />
                              </Box>
                            </FormGroup>
                          </CardContent>
                          <CardActions
                            style={{
                              flexDirection: "row",
                              justifyContent: "space-between",
                            }}
                          >
                            <Button
                              className={classes.button}
                              variant="outlined"
                              size="small"
                              color="inherit"
                              onClick={clearAggregation}
                            >
                              Clear
                            </Button>
                            <Button
                              className={classes.button}
                              style={{ marginRight: "0" }}
                              variant="outlined"
                              size="small"
                              color="inherit"
                              onClick={handleToggle}
                            >
                              Close
                            </Button>
                          </CardActions>
                        </Card>
                      </GridPanel>
                    </ClickAwayListener>
                  </GridPanelWrapper>
                </Box>
              </Box>
            </Grow>
          )}
        </Popper>
      </div>
    );
  };

  const handleExportCsv = () => {
    setExportInProgress(true);
    Meteor.call(
      "exportDelegators",
      Session.get("accountIds"),
      function (error, data) {
        if (error) {
          console.log(error);
          setExportInProgress(false);
          return false;
        }
        let csv = Papa.unparse(data);
        setExportInProgress(false);
        downloadCsv(csv);
      }
    );
  };

  const downloadCsv = (csv) => {
    let blob = new Blob([csv]);
    let a = window.document.createElement("a");
    a.href = window.URL.createObjectURL(blob, { type: "text/plain" });
    a.download = "delegators.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const useDelegatorTotals = (accountId, poolId) =>
    useTracker(() => {
      const totals = DelegatorTotals.find(
        { _id: accountId + "@" + poolId },
        { limit: 1 }
      ).fetch();
      const totalsReady = Session.get("delegatorTotalsReady");
      return {
        delegatorTotals: totals,
        isDelegatorTotalsReady: totalsReady,
      };
    }, []);

  const useDelegatorTotalsByYear = (accountId, poolId) =>
    useTracker(() => {
      const totalsByYear = DelegatorsAggregationYearSummary.find(
        { _id: accountId + "@" + poolId },
        { limit: 1 }
      ).fetch();
      const totalsByYearReady = Session.get("delegatorTotalsByYearReady");
      return {
        delegatorTotalsByYear: totalsByYear,
        isDelegatorTotalsByYearReady: totalsByYearReady,
      };
    }, []);

  const useDelegatorTotalsByMonth = (accountId, poolId) =>
    useTracker(() => {
      const totalsByMonth = DelegatorsAggregationMonthSummary.find(
        { _id: accountId + "@" + poolId },
        { limit: 1 }
      ).fetch();
      const totalsByMonthReady = Session.get("delegatorTotalsByMonthReady");
      return {
        delegatorTotalsByMonth: totalsByMonth,
        isDelegatorTotalsByMonthReady: totalsByMonthReady,
      };
    }, []);

  const { delegatorTotals, isDelegatorTotalsReady } = useDelegatorTotals(
    params.account,
    params.pool
  );

  useEffect(() => {
    if (isDelegatorTotalsReady && delegatorTotals) {
      if (delegatorTotals.length > 0) {
        setSummary(delegatorTotals[0]);
      }
    }
    return () => {};
  }, [delegatorTotals, isDelegatorTotalsReady]);

  useEffect(() => {
    params.totalParams.set(params.account + "@" + params.pool, {
      ...params.totalParams.get(params.account + "@" + params.pool),
      account_id: params.account,
      pool_id: params.pool,
    });
    return () => {};
  }, [params.account, params.pool]);

  const { delegatorTotalsByYear, isDelegatorTotalsByYearReady } =
    useDelegatorTotalsByYear(params.account, params.pool);

  useEffect(() => {
    if (isDelegatorTotalsByYearReady && delegatorTotalsByYear) {
      if (delegatorTotalsByYear.length > 0) {
        setDatatableYearRowCount(delegatorTotalsByYear[0].rowCount);
      }
    }
    return () => {};
  }, [delegatorTotalsByYear, isDelegatorTotalsByYearReady]);

  useEffect(() => {
    params.totalParams2.set(params.account + "@" + params.pool, {
      ...params.totalParams2.get(params.account + "@" + params.pool),
      account_id: params.account,
      pool_id: params.pool,
    });
    return () => {};
  }, [params.account, params.pool]);

  const { delegatorTotalsByMonth, isDelegatorTotalsByMonthReady } =
    useDelegatorTotalsByMonth(params.account, params.pool);

  useEffect(() => {
    if (isDelegatorTotalsByMonthReady && delegatorTotalsByMonth) {
      if (delegatorTotalsByMonth.length > 0) {
        setDatatableMonthRowCount(delegatorTotalsByMonth[0].rowCount);
      }
    }
    return () => {};
  }, [delegatorTotalsByMonth, isDelegatorTotalsByMonthReady]);

  useEffect(() => {
    params.totalParams3.set(params.account + "@" + params.pool, {
      ...params.totalParams3.get(params.account + "@" + params.pool),
      account_id: params.account,
      pool_id: params.pool,
    });
    return () => {};
  }, [params.account, params.pool]);

  const useDelegatorsPage = (accountId, poolId) =>
    useTracker(() => {
      const page = DelegatorsPage.find(
        { _id: accountId + "@" + poolId },
        { limit: 1 }
      ).fetch();
      const pageReady = Session.get("delegatorsReady");
      return {
        delegators: page,
        isDelegatorsReady: pageReady,
      };
    }, []);

  const useDelegatorsYears = (accountId, poolId) =>
    useTracker(() => {
      const pageYears = DelegatorsAggregationYear.find(
        { _id: accountId + "@" + poolId },
        { limit: 1 }
      ).fetch();
      const pageYearsReady = Session.get("delegatorsYearsReady");
      return {
        delegatorsYears: pageYears,
        isDelegatorsYearsReady: pageYearsReady,
      };
    }, []);

  const useDelegatorsMonths = (accountId, poolId) =>
    useTracker(() => {
      const pageMonths = DelegatorsAggregationMonth.find(
        { _id: accountId + "@" + poolId },
        { limit: 1 }
      ).fetch();
      const pageMonthsReady = Session.get("delegatorsMonthsReady");
      return {
        delegatorsMonths: pageMonths,
        isDelegatorsMonthsReady: pageMonthsReady,
      };
    }, []);

  const { delegators, isDelegatorsReady } = useDelegatorsPage(
    params.account,
    params.pool
  );

  const useDelegators = () =>
    useTracker(() => {
      if (
        isDelegatorsReady &&
        delegators &&
        delegators.length > 0
      ) {
        if (loadingRows) {
          setLoadingRows(false);
        }

        if (delegators[0].rows?.length > 0) {
          setDelegatorsPage([...delegators[0].rows]);
        }
      }

      return {};
    }, [delegators, isDelegatorsReady]);

  useDelegators();

  function getMethodName(FullMethodName) {
    return FullMethodName === "deposit"
      ? "D"
      : FullMethodName === "deposit_and_stake"
      ? "DS"
      : FullMethodName === "withdraw_all"
      ? "WA"
      : FullMethodName === "withdraw"
      ? "W"
      : FullMethodName === "stake"
      ? "S"
      : FullMethodName === "stake_all"
      ? "SA"
      : FullMethodName === "unstake"
      ? "U"
      : FullMethodName === "unstake_all"
      ? "UA"
      : FullMethodName === "claim"
      ? "C"
      : FullMethodName;
  }

  useEffect(() => {
    if (delegatorsPage.length > 0) {
      setRows(
        convertDelegatorsToRows(
          delegatorsPage,
          stateCtx.config.currency,
          (transactions) => {
            return transactions
              ? transactions.map((i, k) => (
                <Chip
                  size="small"
                  color="primary"
                  key={"rowKey-" + k}
                  clickable
                  component="a"
                  target="_blank"
                  href={
                    "https://explorer.mainnet.near.org/transactions/" +
                    i.transaction_hash
                  }
                  label={getMethodName(i.method_name)}
                />
              ))
              : null;
          },
          (transactions) => {
            return transactions
              ? transactions.map((i, k) =>
                i.amount > 0 && transactions.length < 3 ? (
                  <Chip
                    className={classes.tableCellText}
                    size="small"
                    variant="outlined"
                    key={"transactionKey-" + k}
                    label={"Ⓝ" + i.amount}
                  />
                ) : null
              )
              : null;
          }
        )
      );
    }

    if (params.account === params.lockupAccountMonitor) {
      Session.set("lockupAccountExist", delegatorsPage.length > 0);
    }

    return () => {};
  }, [delegatorsPage]);

  const { delegatorsYears, isDelegatorsYearsReady } = useDelegatorsYears(
    params.account,
    params.pool
  );

  useEffect(() => {
    if (
      isDelegatorsYearsReady &&
      delegatorsYears &&
      delegatorsYears.length > 0
    ) {
      if (delegatorsYears[0].rows.length > 0) {
        setDatatableYearGroupedRows(delegatorsYears[0].rows);
      }
      if (loadingYearRows) {
        setLoadingYearRows(false);
      }
    }
    return () => {};
  }, [delegatorsYears, isDelegatorsYearsReady]);

  const { delegatorsMonths, isDelegatorsMonthsReady } = useDelegatorsMonths(
    params.account,
    params.pool
  );

  useEffect(() => {
    if (
      isDelegatorsMonthsReady &&
      delegatorsMonths &&
      delegatorsMonths.length > 0
    ) {
      if (delegatorsMonths[0].rows.length > 0) {
        setDatatableMonthGroupedRows(delegatorsMonths[0].rows);
      }
      if (loadingMonthRows) {
        setLoadingMonthRows(false);
      }
    }
    return () => {};
  }, [delegatorsMonths, isDelegatorsMonthsReady]);

  useEffect(() => {
    params.params.set(params.account + "@" + params.pool, {
      ...params.params.get(params.account + "@" + params.pool),
      account_id: params.account,
      pool_id: params.pool,
      page: page,
      page_size: pageSize,
      sorting: sortModel[0],
    });
    return () => {};
  }, [params.account, params.pool, page, pageSize, sortModel]);

  useEffect(() => {
    params.params2.set(params.account + "@" + params.pool, {
      ...params.params2.get(params.account + "@" + params.pool),
      account_id: params.account,
      pool_id: params.pool,
      page: datatableYearPage,
      page_size: datatableYearPageSize,
      sorting: datatableYearSortModel[0],
    });
    return () => {};
  }, [
    params.account,
    params.pool,
    datatableYearPage,
    datatableYearPageSize,
    datatableYearSortModel,
  ]);

  useEffect(() => {
    params.params3.set(params.account + "@" + params.pool, {
      ...params.params3.get(params.account + "@" + params.pool),
      account_id: params.account,
      pool_id: params.pool,
      page: datatableMonthPage,
      page_size: datatableMonthPageSize,
      sorting: datatableMonthSortModel[0],
    });
    return () => {};
  }, [
    params.account,
    params.pool,
    datatableMonthPage,
    datatableMonthPageSize,
    datatableMonthSortModel,
  ]);

  const gridRef1 = React.createRef();
  const gridRef2 = React.createRef();
  const gridRef3 = React.createRef();
  const classes = useStyles();

  const useAccountDataReadyStatus = () =>
    useTracker(() => {
      return (
        ((rows.length > 0 &&
          datatableYearGroupedRows.length > 0 &&
          datatableMonthGroupedRows.length > 0 &&
          summary.rowCount > 0 &&
          datatableYearRowCount > 0 &&
          datatableMonthRowCount > 0) ||
          (summary.rowCount === 0 &&
            datatableYearRowCount === 0 &&
            datatableMonthRowCount === 0)) &&
        !loadingRows &&
        !loadingYearRows &&
        !loadingMonthRows
      );
    }, [
      rows,
      summary,
      datatableYearGroupedRows,
      datatableMonthGroupedRows,
      datatableYearRowCount,
      datatableMonthRowCount,
      loadingRows,
      loadingYearRows,
      loadingMonthRows,
    ]);
  const isAccountDataReady = useAccountDataReadyStatus();

  function pageChangeHandle(newPage) {
    setLoadingRows(true);
    setPage(newPage);
  }

  function pageSizeChangeHandle(newPageSize) {
    setLoadingRows(true);
    setPageSize(newPageSize);
  }

  function sortModelChangeHandle(model) {
    setLoadingRows(true);
    setSortModel(model);
  }

  function pageMonthsChangeHandle(newPage) {
    setLoadingMonthRows(true);
    setDatatableMonthPage(newPage);
  }

  function pageSizeMonthsChangeHandle(newPageSize) {
    setLoadingMonthRows(true);
    setDatatableMonthPageSize(newPageSize);
  }

  function sortModelMonthsChangeHandle(model) {
    setLoadingMonthRows(true);
    setDatatableMonthSortModel(model);
  }

  function pageYearsChangeHandle(newPage) {
    setLoadingYearRows(true);
    setDatatableYearPage(newPage);
  }

  function pageSizeYearsChangeHandle(newPageSize) {
    setLoadingYearRows(true);
    setDatatableYearPageSize(newPageSize);
  }

  function sortModelYearsChange(model) {
    setLoadingYearRows(true);
    setDatatableYearSortModel(model);
  }

  return (
    <>
      {!isAccountDataReady || exportInProgress ? <Loading /> : null}
      {rows.length > 0 &&
      datatableYearGroupedRows.length > 0 &&
      datatableMonthGroupedRows.length > 0 &&
      summary.rowCount > 0 &&
      datatableYearRowCount > 0 &&
      datatableMonthRowCount > 0 ? (
        <>
          {((params.showLockupOrOwner === "owner" &&
            rows[0].account !== params.lockupAccountMonitor) ||
            (params.showLockupOrOwner === "lockup" &&
              rows[0].account === params.lockupAccountMonitor)) && (
            <>
              <Grid container direction="row" className={classes.grid}>
                <Grid item xs={12}>
                  <Card elevation={0} className={classes.card}>
                    <CardContent>
                      <TableContainer
                        component={Paper}
                        elevation={0}
                        className={classes.table}
                        style={{ display: "flex", overflow: "hidden" }}
                      >
                        <Table
                          style={{
                            display: "flex",
                            flex: 1,
                            maxWidth: "100%",
                          }}
                        >
                          <TableBody
                            style={{
                              display: "flex",
                              flex: 1,
                              maxWidth: "100%",
                            }}
                          >
                            <StyledTableRow
                              style={{
                                display: "flex",
                                flex: 1,
                                maxWidth: "100%",
                              }}
                            >
                              <StyledTableCell
                                className={classes.mobileGridCell}
                                style={{ display: "flex", flex: 1 }}
                              >
                                <Grid
                                  container
                                  wrap="nowrap"
                                  spacing={2}
                                  alignItems="center"
                                >
                                  <Grid item xs zeroMinWidth>
                                    <Typography
                                      noWrap
                                      className={classes.tableContrastText}
                                      variant="h5"
                                    >
                                      {rows[0].account}
                                    </Typography>
                                  </Grid>
                                  <Grid item xs={2}>
                                    <CopyToClipboard text={rows[0].account}>
                                      <IconButton size="small">
                                        <FilterNoneIcon
                                          className="cellHeader"
                                          fontSize="small"
                                        />
                                      </IconButton>
                                    </CopyToClipboard>
                                  </Grid>
                                </Grid>
                              </StyledTableCell>
                            </StyledTableRow>
                          </TableBody>
                        </Table>
                      </TableContainer>
                      <TableContainer
                        component={Paper}
                        elevation={0}
                        className={classes.table}
                      >
                        <Table responsive="true">
                          <TableBody>
                            <StyledTableRow className={classes.mobileGrid}>
                              <StyledTableCell
                                className={classes.mobileGridCell}
                              >
                                <span className={classes.cellTitle}>
                                  Total rewards earned (over period)
                                </span>
                                <Typography variant="h5">
                                  Ⓝ{" "}
                                  {summary.rewards
                                    .toString()
                                    .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                                </Typography>
                              </StyledTableCell>
                              <StyledTableCell
                                className={classes.mobileGridCell}
                              >
                                <span className={classes.cellTitle}>
                                  Total unstaked (over period)
                                </span>
                                <Typography variant="h5">
                                  Ⓝ{" "}
                                  <span>
                                    {summary.unStaked
                                      .toString()
                                      .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                                  </span>
                                </Typography>
                              </StyledTableCell>
                              <StyledTableCell
                                className={classes.mobileGridCell}
                              >
                                <span className={classes.cellTitle}>
                                  Total staked (over period)
                                </span>
                                <Typography variant="h5">
                                  Ⓝ{" "}
                                  <span>
                                    {summary.staked
                                      .toString()
                                      .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                                  </span>
                                </Typography>
                              </StyledTableCell>
                              <StyledTableCell
                                className={classes.mobileGridCell}
                              >
                                <span className={classes.cellTitle}>
                                  Total withdrawn (over period)
                                </span>
                                <Typography variant="h5">
                                  Ⓝ{" "}
                                  <span>
                                    {summary.withdrawn
                                      .toString()
                                      .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                                  </span>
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
              <div>
                <Container
                  maxWidth={false}
                  style={{ width: "100%", marginTop: 5 }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      height: "100%",
                    }}
                  >
                    <div style={{ flexGrow: 1 }}>
                      <DataGrid
                        style={{
                          display: !(checkedYear || checkedMonth)
                            ? "block"
                            : "none",
                        }}
                        rows={rows}
                        columns={datatableColumns}
                        autoHeight={true}
                        pagination
                        pageSize={pageSize}
                        rowsPerPageOptions={[25, 50, 100]}
                        rowCount={summary.rowCount}
                        paginationMode="server"
                        onPageChange={pageChangeHandle}
                        onPageSizeChange={pageSizeChangeHandle}
                        disableColumnMenu={true}
                        disableColumnResize={true}
                        disableColumnReorder={true}
                        sortingMode="server"
                        sortingOrder={["desc", "asc"]}
                        sortModel={sortModel}
                        onSortModelChange={sortModelChangeHandle}
                        ref={gridRef1}
                        components={{
                          Toolbar: CustomToolbar,
                          Footer: CustomFooter,
                        }}
                        componentsProps={{
                          toolbar: {
                            color: "secondary",
                          },
                          footer: {
                            columns: datatableColumns,
                            colHeaders: gridRef1,
                            summary: summary,
                          },
                          header: {
                            columns: datatableColumns,
                            colHeaders: gridRef1,
                            summary: summary,
                          },
                        }}
                      />
                      <DataGrid
                        style={{ display: checkedMonth ? "block" : "none" }}
                        rows={datatableMonthGroupedRows}
                        columns={datatableMonthGroupedColumns}
                        autoHeight={true}
                        pagination
                        pageSize={datatableMonthPageSize}
                        rowsPerPageOptions={[25, 50, 100]}
                        rowCount={datatableMonthRowCount}
                        paginationMode="server"
                        onPageChange={pageMonthsChangeHandle}
                        onPageSizeChange={pageSizeMonthsChangeHandle}
                        disableColumnMenu={true}
                        disableColumnResize={true}
                        disableColumnReorder={true}
                        sortingMode="server"
                        sortingOrder={["desc", "asc"]}
                        sortModel={datatableMonthSortModel}
                        onSortModelChange={sortModelMonthsChangeHandle}
                        ref={gridRef2}
                        components={{ Toolbar: CustomToolbar }}
                        componentsProps={{
                          toolbar: {
                            color: "secondary",
                          },
                          header: {
                            columns: datatableMonthGroupedColumns,
                            colHeaders: gridRef2,
                            summary: summary,
                          },
                        }}
                      />
                      <DataGrid
                        style={{
                          display:
                            checkedYear && !checkedMonth ? "block" : "none",
                        }}
                        rows={datatableYearGroupedRows}
                        columns={datatableYearGroupedColumns}
                        autoHeight={true}
                        pagination
                        pageSize={datatableYearPageSize}
                        rowsPerPageOptions={[25, 50, 100]}
                        rowCount={datatableYearRowCount}
                        paginationMode="server"
                        onPageChange={pageYearsChangeHandle}
                        onPageSizeChange={pageSizeYearsChangeHandle}
                        disableColumnMenu={true}
                        disableColumnResize={true}
                        disableColumnReorder={true}
                        sortingMode="server"
                        sortingOrder={["desc", "asc"]}
                        sortModel={datatableYearSortModel}
                        onSortModelChange={sortModelYearsChange}
                        ref={gridRef3}
                        components={{ Toolbar: CustomToolbar }}
                        componentsProps={{
                          toolbar: {
                            color: "secondary",
                          },
                          header: {
                            columns: datatableYearGroupedColumns,
                            colHeaders: gridRef3,
                            summary: summary,
                          },
                        }}
                      />
                    </div>
                  </div>
                  <Box>
                    <Typography
                      variant="body2"
                      component="span"
                      align="justify"
                    >
                      {"* "} D - deposit, DS - deposit_and_stake, WA -
                      withdraw_all, W - withdraw, S - stake, SA - stake_all, U -
                      unstake, UA - unstake_all, C - claim from farm.
                    </Typography>
                  </Box>
                </Container>
              </div>
            </>
          )}
        </>
      ) : null}
    </>
  );
};

const TableBlock = (params) => {
  const accounts = params.accounts;

  return (
    <>
      {accounts.map((account, key) => (
        <>
          <TableRows
            key={"tableRowsKey-" + key}
            account={account}
            pool={params.pool}
            params={params.params}
            params2={params.params2}
            params3={params.params3}
            totalParams={params.totalParams}
            totalParams2={params.totalParams2}
            totalParams3={params.totalParams3}
            showLockupOrOwner={params.showLockupOrOwner}
            lockupAccountMonitor={params.lockupAccountMonitor}
          />
        </>
      ))}
    </>
  );
};

const FilterStaticDateRange = ({ handleClose, handleSave }) => {
  const stateCtx = useGlobalState();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [dateRange, setDateRange] = useState(stateCtx.config.dateRange);

  const useStyles = makeStyles((theme) => ({
    root: {
      width: "fit-content",
      color: theme.palette.text.secondary,
    },
    saveBtn: {
      color: "#fff",
      backgroundColor:
        theme.palette.type === "light"
          ? theme.palette.primary.light
          : theme.palette.primary.dark,
    },
    cancelBtn: {
      color:
        theme.palette.type === "light"
          ? theme.palette.primary.light
          : theme.palette.primary.dark,
      borderColor:
        theme.palette.type === "light"
          ? theme.palette.primary.light
          : theme.palette.primary.dark,
    },
    chip: {
      display: "flex",
      justifyContent: "center",
      flexWrap: "wrap",
      "& > *": {
        margin: theme.spacing(0.5),
      },
    },
  }));

  const classes = useStyles();

  const definedRanges = [
    {
      label: "Last 7 days",
      startDate: dateUtils.last7days(),
      endDate: dateUtils.toHTML5FMTDate(new Date()),
    },
    {
      label: "Last 14 days",
      startDate: dateUtils.last14days(),
      endDate: dateUtils.toHTML5FMTDate(new Date()),
    },
    {
      label: "Last 30 days",
      startDate: dateUtils.last30days(),
      endDate: dateUtils.toHTML5FMTDate(new Date()),
    },
    {
      label: "Last 3 months",
      startDate: dateUtils.last3months(),
      endDate: dateUtils.toHTML5FMTDate(new Date()),
    },
    {
      label: "Last 12 months",
      startDate: dateUtils.last12months(),
      endDate: dateUtils.toHTML5FMTDate(new Date()),
    },
    {
      label: "Month to date",
      startDate: dateUtils.monthsToDate(),
      endDate: dateUtils.toHTML5FMTDate(new Date()),
    },
    {
      label: "Quarter to date",
      startDate: dateUtils.quarterToDate(),
      endDate: dateUtils.toHTML5FMTDate(new Date()),
    },
    {
      label: "All time",
      startDate: dateUtils.toHTML5FMTDate(new Date("2020-10-20")),
      endDate: dateUtils.toHTML5FMTDate(new Date()),
    },
  ];

  const handleDateRange = (newValue) => {
    if (newValue[0] && newValue[1]) {
      setDateRange({
        ...dateRange,
        startDate: dateUtils.toHTML5FMTDate(newValue[0]),
        endDate: dateUtils.toHTML5FMTDate(newValue[1]),
      });
    }
  };

  const handleDefinedRange = (item) => {
    setDateRange({
      ...dateRange,
      startDate: dateUtils.toHTML5FMTDate(item.startDate),
      endDate: dateUtils.toHTML5FMTDate(item.endDate),
    });
  };

  const isMenuItemSelected = (item) => {
    return (
      JSON.stringify([item.startDate, item.endDate]) ===
      JSON.stringify([dateRange.startDate, dateRange.endDate])
    );
  };

  const handleStartDateChange = (e) => {
    if (e.target.value) {
      setDateRange({
        ...dateRange,
        startDate: dateUtils.toHTML5FMTDate(new Date(e.target.value)),
      });
    }
  };

  const handleEndDateChange = (e) => {
    if (e.target.value) {
      setDateRange({
        ...dateRange,
        endDate: dateUtils.toHTML5FMTDate(new Date(e.target.value)),
      });
    }
  };

  return (
    <LocalizationProvider dateAdapter={DateFnsAdapter}>
      <Box display="flex" flexDirection="column">
        <Box>
          <Grid container className={classes.root}>
            {!isMobile && (
              <>
                <Box component="ul" p={0}>
                  {definedRanges.map((item) => (
                    <MenuItem
                      key={"menuItem-" + item.label}
                      value={item}
                      selected={isMenuItemSelected(item)}
                      onClick={() => handleDefinedRange(item)}
                    >
                      {item.label}
                    </MenuItem>
                  ))}
                  <Divider orientation="vertical" flexItem />
                </Box>
                <Divider orientation="vertical" flexItem />
              </>
            )}
            <Box>
              <Box className={classes.chip}>
                {isMobile &&
                  definedRanges.map((item) => (
                    <Chip
                      variant="outlined"
                      key={"chipRangeKey-" + item.label}
                      label={item.label}
                      onClick={() => handleDefinedRange(item)}
                    />
                  ))}
              </Box>

              <StaticDateRangePicker
                displayStaticWrapperAs={!isMobile ? "desktop" : "mobile"}
                value={[
                  dateRange.startDate,
                  dateRange.endDate
                    ? dateRange.endDate
                    : dateUtils.toHTML5FMTDate(Date.now()),
                ]}
                onChange={(newValue) => handleDateRange(newValue)}
                renderInput={(startProps, endProps) => (
                  <>
                    <TextField defaultValue={""} {...startProps} />
                    <DateRangeDelimiter> to </DateRangeDelimiter>
                    <TextField defaultValue={""} {...endProps} />
                  </>
                )}
              />
              <Divider />
              <Box
                display="flex"
                alignItems="center"
                justifyContent="space-between"
                style={{ padding: 8 }}
              >
                {!isMobile && (
                  <Box display="flex" alignItems="center">
                    <Grid container spacing={1} alignItems="center">
                      <Grid item>
                        <TextField
                          variant="filled"
                          id="from-date"
                          label="From"
                          type="date"
                          value={dateFormat(dateRange.startDate, "yyyy-mm-dd")}
                          InputProps={{
                            disableUnderline: true,
                          }}
                          onChange={handleStartDateChange}
                          InputLabelProps={{
                            shrink: true,
                          }}
                        />
                      </Grid>
                      <Grid item>
                        <ArrowRightAltIcon />
                      </Grid>
                      <Grid item>
                        <TextField
                          variant="filled"
                          id="to-date"
                          label="to"
                          type="date"
                          value={dateFormat(
                            dateRange.endDate ? dateRange.endDate : Date.now(),
                            "yyyy-mm-dd"
                          )}
                          InputProps={{
                            disableUnderline: true,
                          }}
                          onChange={handleEndDateChange}
                          InputLabelProps={{
                            shrink: true,
                          }}
                        />
                      </Grid>
                    </Grid>
                  </Box>
                )}
                <Box display="flex">
                  <Grid container spacing={1}>
                    <Grid item>
                      <Button
                        className={classes.cancelBtn}
                        variant="outlined"
                        onClick={handleClose}
                      >
                        Cancel
                      </Button>
                    </Grid>
                    <Grid item>
                      <Button
                        className={classes.saveBtn}
                        variant="contained"
                        onClick={() => handleSave({ dateRange })}
                        disableElevation
                      >
                        Save
                      </Button>
                    </Grid>
                  </Grid>
                </Box>
              </Box>
            </Box>
          </Grid>
        </Box>
      </Box>
    </LocalizationProvider>
  );
};

const MoreTextMessage = (props) => {
  const defaultProps = {
    lines: 3,
    message: "",
  };
  const { lines, message } = { ...defaultProps, ...props };

  const [moreText, setMoreText] = useState({
    expanded: false,
    truncated: false,
  });

  const handleTruncate = (truncated) => {
    if (moreText.truncated !== truncated) {
      setMoreText({
        ...moreText,
        truncated,
      });
    }
  };

  const toggleLines = (event) => {
    event.preventDefault();
    setMoreText({
      ...moreText,
      expanded: !moreText.expanded,
    });
  };

  const { expanded, truncated } = moreText;

  return (
    <>
      <Truncate
        lines={!expanded && lines}
        style={{ color: "#FFF" }}
        ellipsis={
          <>
            ...{" "}
            <IconButton onClick={toggleLines} size="small">
              <ExpandMoreIcon />
            </IconButton>
          </>
        }
        onTruncate={handleTruncate}
      >
        <Box
          sx={{ color: "#FFF" }}
          dangerouslySetInnerHTML={{ __html: message }}
        />
      </Truncate>
      {!truncated && expanded && (
        <Box display="flex" justifyContent="flex-end" sx={{ color: "#FFF" }}>
          <IconButton onClick={toggleLines} size="small">
            <ExpandLessIcon />
          </IconButton>
        </Box>
      )}
    </>
  );
};

const Message = ({ show, handleClose }) => {
  const useStyles = makeStyles((theme) => ({
    button: {
      padding: "8px 25px",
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
    secondButton: {
      padding: "8px 25px",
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
  const classes = useStyles();
  return (
    <>
      {show && (
        <Dialog
          open={true}
          aria-labelledby="alert-dialog-title"
          aria-describedby="alert-dialog-description"
        >
          <DialogContent>
            <DialogContentText id="alert-dialog-description">
              <Box display="flex" flexDirection="column" alignItems="center">
                <Typography id="modal-title" variant="h6">
                  Something went wrong
                </Typography>
                <Typography id="modal-description" variant="overline">
                  This action can be performed only for your own account.
                </Typography>
              </Box>
            </DialogContentText>
            <Box display="flex" justifyContent="flex-end">
              <Button
                variant="contained"
                onClick={() => handleClose(false)}
                className={classes.button}
                disableElevation
              >
                Got it
              </Button>
            </Box>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};

const UserPage = () => {
  const { accountId } = useParams();
  const stateCtx = useGlobalState();
  const mutationCtx = useGlobalMutation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isReadMessage = stateCtx.config.isReadMessage;

  const [lockupExists, setLockupExists] = useState(false);
  // const [fRewards, setFRewards] = useState([]);
  const [ownerAccountExists, setOwnerAccountExists] = useState(null);
  const [ownerAccountDetails, setOwnerAccountDetails] = useState(null);
  const [accountPools, setAccountPools] = useState(null);
  const [currentPool, setCurrentPool] = React.useState(null);
  const [filterDateAnchorEl, setFilterDateAnchorEl] = useState(null);
  const dateFilterMenuOpen = Boolean(filterDateAnchorEl);

  const accountMonitor = accountId;
  const lockupAccountMonitor = accountToLockup(accountId) + ".lockup.near";

  const queryParams = new ReactiveDict();
  const queryParams2 = new ReactiveDict();
  const queryParams3 = new ReactiveDict();
  const totalParams = new ReactiveDict();
  const totalParams2 = new ReactiveDict();
  const totalParams3 = new ReactiveDict();

  function setDateRange(dateRange) {
    Session.set("dateRange", {
      startDate:
        dateRange && dateRange.startDate
          ? new Date(dateRange.startDate).toISOString()
          : undefined,
      endDate:
        dateRange && dateRange.endDate
          ? new Date(dateRange.endDate).toISOString()
          : undefined,
    });
  }

  function addDateRangeToFilterCondition(params, dateRange) {
    const paramsArray = Object.values(params.all());
    paramsArray.map((param) => {
      params.set(param.account_id + "@" + param.pool_id, {
        ...params.get(param.account_id + "@" + param.pool_id),
        dateRange: dateRange,
      });
    });
  }

  Tracker.autorun(() => {
    if (!Session.get("accountIds")) {
      Session.set("accountIds", [accountMonitor, lockupAccountMonitor]);
    }
    if (!Session.get("dateRange")) {
      setDateRange(stateCtx.config.dateRange);
    }

    addDateRangeToFilterCondition(totalParams, Session.get("dateRange"));
    if (Object.values(totalParams.all()).length > 0) {
      const delegatorTotalsHandle = Meteor.subscribe(
        "DelegatorTotals",
        totalParams.all()
      );
      Tracker.autorun(() => {
        const isDelegatorTotalsReady = delegatorTotalsHandle.ready();
        setTimeout(() => {
          Session.set("delegatorTotalsReady", isDelegatorTotalsReady);
          if (isDelegatorTotalsReady) {
            delegatorTotalsHandle.stop();
          }
        }, 0);
      });
    }

    addDateRangeToFilterCondition(queryParams, Session.get("dateRange"));
    if (Object.values(queryParams.all()).length > 0) {
      const delegatorsHandle = Meteor.subscribe(
        "DelegatorsPage",
        queryParams.all()
      );
      Tracker.autorun(() => {
        const isDelegatorsReady = delegatorsHandle.ready();
        setTimeout(() => {
          Session.set("delegatorsReady", isDelegatorsReady);
          if (isDelegatorsReady) {
            delegatorsHandle.stop();
          }
        }, 0);
      });
    }

    addDateRangeToFilterCondition(totalParams2, Session.get("dateRange"));
    if (Object.values(totalParams2.all()).length > 0) {
      const delegatorYearsTotalsHandle = Meteor.subscribe(
        "DelegatorsAggregationYearSummary",
        totalParams2.all()
      );
      Tracker.autorun(() => {
        const isDelegatorYearsTotalsReady = delegatorYearsTotalsHandle.ready();
        setTimeout(() => {
          Session.set(
            "delegatorTotalsByYearReady",
            isDelegatorYearsTotalsReady
          );
          if (isDelegatorYearsTotalsReady) {
            delegatorYearsTotalsHandle.stop();
          }
        }, 0);
      });
    }

    addDateRangeToFilterCondition(queryParams2, Session.get("dateRange"));
    if (Object.values(queryParams2.all()).length > 0) {
      const delegatorsYearsHandle = Meteor.subscribe(
        "DelegatorsAggregationYear",
        queryParams2.all()
      );
      Tracker.autorun(() => {
        const isDelegatorsYearsReady = delegatorsYearsHandle.ready();
        setTimeout(() => {
          Session.set("delegatorsYearsReady", isDelegatorsYearsReady);
          if (isDelegatorsYearsReady) {
            delegatorsYearsHandle.stop();
          }
        }, 0);
      });
    }

    addDateRangeToFilterCondition(totalParams3, Session.get("dateRange"));
    if (Object.values(totalParams3.all()).length > 0) {
      const delegatorMonthsTotalsHandle = Meteor.subscribe(
        "DelegatorsAggregationMonthSummary",
        totalParams3.all()
      );
      Tracker.autorun(() => {
        const isDelegatorMonthsTotalsReady =
          delegatorMonthsTotalsHandle.ready();
        setTimeout(() => {
          Session.set(
            "delegatorTotalsByMonthReady",
            isDelegatorMonthsTotalsReady
          );
          if (isDelegatorMonthsTotalsReady) {
            delegatorMonthsTotalsHandle.stop();
          }
        }, 0);
      });
    }

    addDateRangeToFilterCondition(queryParams3, Session.get("dateRange"));
    if (Object.values(queryParams3.all()).length > 0) {
      const delegatorsMonthsHandle = Meteor.subscribe(
        "DelegatorsAggregationMonth",
        queryParams3.all()
      );
      Tracker.autorun(() => {
        const isDelegatorsMonthsReady = delegatorsMonthsHandle.ready();
        setTimeout(() => {
          Session.set("delegatorsMonthsReady", isDelegatorsMonthsReady);
          if (isDelegatorsMonthsReady) {
            delegatorsMonthsHandle.stop();
          }
        }, 0);
      });
    }
  });

  const useStyles = makeStyles((theme) => ({
    root: {
      backgroundColor: theme.palette.type === "light" ? "#f5f5f5" : "#0d121e",
      minHeight: "100vh",
    },
    container: {
      backgroundColor:
        theme.palette.type === "light"
          ? theme.palette.grey[600]
          : theme.palette.grey[500],
      marginTop: 25,
    },
    card: {
      width: "100%",
      borderRadius: 16,
      padding: theme.spacing(1),
      "& .cellHeader": {
        color: theme.palette.type === "light" ? "#868686" : "#7284A6",
      },
    },
    alert: {
      padding: theme.spacing(2),
      borderRadius: 8,
      backgroundColor: theme.palette.type === "light" ? "#2050E9" : "#28A6ED",
      color: "#fff",
      "& a": {
        color: theme.palette.type === "light" ? "#ACDFFC" : "#92A4C5",
      },
    },
    table: {
      width: "100%",
      borderRadius: 12,
      marginBottom: 10,
    },
    cellTitle: {
      fontSize: "0.75rem",
      lineHeight: "2rem",
      letterSpacing: ".1rem",
      color: theme.palette.table.cell.main,
    },
    tabs: {
      border: "1px solid",
      borderColor: theme.palette.type === "light" ? "#868686" : "#5B6A87",
      borderRadius: theme.spacing(0.75),
      "& .MuiTab-root:hover": {
        color: theme.palette.type === "light" ? "#646464" : "#fff",
      },
      "& .MuiTab-textColorPrimary": {
        color: theme.palette.type === "light" ? "#424242" : "#92A4C5",
      },
      "& .MuiTab-textColorPrimary.Mui-selected": {
        color: theme.palette.type === "light" ? "#424242" : "#92A4C5",
      },
      "& .MuiTab-textColorPrimary.Mui-selected:hover": {
        color: "#3f50b5",
      },
      "& .Mui-selected": {
        background: theme.palette.type === "light" ? "#E1E1E1" : "#2D384B",
        borderRadius: theme.spacing(0.75),
      },
    },
    filterDateBtn: {
      display: "flex",
      justifyContent: "flex-end",
      backgroundColor: "transparent",
      [theme.breakpoints.down("md")]: {
        width: "100%",
        justifyContent: "space-between",
      },
    },
    filterBox: {
      display: "flex",
      alignItems: "center",
      justifyContent: "flex-end",
      [theme.breakpoints.down("md")]: {
        alignItems: "start",
        flexDirection: "column",
        justifyContent: "flex-start",
      },
      flex: 1,
    },
    datePeriod: {
      marginRight: 6,
      color: theme.palette.type === "light" ? "#424242" : "#FFFFFF",
    },
    dateRange: {
      color: theme.palette.type === "light" ? "#424242" : "#92A4C5",
    },
    menu: {
      maxWidth: "100%",
      borderRadius: 12,
    },
    menuContent: {
      width: "fit-content",
      borderRadius: theme.shape.borderRadius,
      color: theme.palette.text.secondary,
      "& .MuiPaper-elevation5": {
        boxShadow: "none",
      },
      "& .MuiTypography-colorTextPrimary": {
        color: theme.palette.text.primary,
      },
    },
    select: {
      borderRadius: 8,
      "& .MuiFilledInput-input": {
        padding: "16px 12px 10px",
      },
    },
    button: {
      marginRight: theme.spacing(2),
      [theme.breakpoints.down("md")]: {
        padding: theme.spacing(1),
      },
    },
    containedButton: {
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
    poolBtnGroup: {
      gap: theme.spacing(1),
      padding: theme.spacing(1),
      "& .MuiButton-contained": {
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
      "& .MuiButton-outlined": {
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
    },
  }));

  const classes = useStyles();

  Tracker.autorun(() => {
    if (Session.get("lockupAccountExist") !== undefined) {
      if (!lockupExists && Session.get("lockupAccountExist")) {
        setLockupExists(true);
      } else if (lockupExists && !Session.get("lockupAccountExist")) {
        setLockupExists(false);
      }
    }
  });

  useEffect(() => {
    accountExists(accountMonitor)
      .then((r) => {
        setOwnerAccountExists(r);
      })
      .catch((e) => {
        console.log(e);
      });
    return () => {};
  }, []);

  useEffect(() => {
    if (ownerAccountExists) {
      getAccountInfo(accountMonitor)
        .then((r) => {
          setOwnerAccountDetails(r);
        })
        .catch((e) => {
          console.log(e);
        });
    }
    return () => {};
  }, [ownerAccountExists]);

  const useValidatorPools = (account_ids, dateRange) =>
    useTracker(() => {
      let subscription = null;
      let pools = null;
      if (account_ids && dateRange) {
        subscription = Meteor.subscribe(
          "ValidatorPools",
          account_ids,
          dateRange
        );
        pools = ValidatorPools.find({}, { sort: { _id: 1 } }).fetch();
      }

      return {
        pools: pools,
        isPoolsLoading: subscription ? !subscription.ready() : null,
      };
    }, []);

  /*const useLastFarms = () =>
    useTracker(() => {
      const subscription = Meteor.subscribe("LastFarms");
      const lastFarms = LastFarms.findOne();

      return {
        lastFarms: lastFarms,
        isLastFarmsLoading: !subscription.ready(),
      };
    }, []);*/

  const { pools, isPoolsLoading } = useValidatorPools(
    Session.get("accountIds"),
    Session.get("dateRange")
  );
  //const { lastFarms, isLastFarmsLoading } = useLastFarms();

  /*useEffect(async () => {
    if (!isLastFarmsLoading && lastFarms && lastFarms.farms) {
      const farmRewards = [];
      for (const f of lastFarms.farms) {
        const reward = await GetUnclaimedReward(
          accountMonitor,
          f.pool_id,
          f.farm_id
        );
        if (reward > 0) {
          f.unclaimed_reward_balance = reward;
          farmRewards.push(f);
        }
      }
      setFRewards(farmRewards);
    }
    return () => {};
  }, [isLastFarmsLoading, lastFarms]);*/

  /*const GetUnclaimedReward = async (account_id, pool_id, farm_id) => {
    try {
      const rawResult = await provider.query({
        request_type: "call_function",
        account_id: pool_id,
        method_name: "get_unclaimed_reward",
        args_base64: Buffer.from(
          `{"account_id": "${account_id}", "farm_id": ${farm_id} }`
        ).toString("base64"),
        finality: "final",
      });
      return parseInt(JSON.parse(Buffer.from(rawResult.result)));
    } catch (error) {
      return 0;
    }
  };*/

  useEffect(() => {
    if (!isPoolsLoading && pools) {
      setAccountPools(pools);
      setCurrentPool(0);
    }
    return () => {};
  }, [isPoolsLoading, pools]);

  function onTabChangeHandle(event, value) {
    setCurrentPool(value);
  }

  const handleFilterDateRangeShow = (event) => {
    setFilterDateAnchorEl(event.currentTarget);
  };

  const handleFilterDateRangeClose = () => {
    setFilterDateAnchorEl(null);
  };

  const handleFilterDateRangeSave = ({ dateRange }) => {
    if (dateRange.endDate === dateUtils.toHTML5FMTDate(new Date())) {
      dateRange.endDate = undefined;
    }
    mutationCtx.updateConfig({
      dateRange: dateRange,
    });
    setDateRange(dateRange);
    //   setAccountPools([]);
    //   setCurrentPool(null);
    handleFilterDateRangeClose();
  };

  const [showConnectWallet, setShowConnectWallet] = useState(false);
  const [showMessage, setShowMessage] = useState(false);

  /*const handleClaim = async (rewards) => {
    const account = window.walletConnection.getAccountId();
    if (!account || !window.walletConnection._keyStore) {
      return;
    }
    if (
      (rewards.item.account_id !== accountMonitor &&
        rewards.item.account_id !== lockupAccountMonitor) ||
      accountMonitor !== account
    ) {
      setShowMessage(true);
    } else {
      const tokenContract = new nearApi.Contract(
        window.walletConnection.account(),
        rewards.item.token_id,
        {
          viewMethods: ["storage_balance_of", "storage_balance_bounds"],
          changeMethods: ["storage_deposit"],
        }
      );
      const poolContract = new nearApi.Contract(
        window.walletConnection.account(),
        rewards.item.pool_id,
        {
          changeMethods: ["claim"],
        }
      );
      const storageBalance = await tokenContract.storage_balance_of({
        account_id: account,
      });
      if (storageBalance && storageBalance.total) {
        await poolContract.claim(
          {
            token_id: rewards.item.token_id,
          },
          FARMING_CLAIM_GAS,
          FARMING_CLAIM_YOCTO
        );
      } else {
        const storageBalanceBounds =
          await tokenContract.storage_balance_bounds();
        if (storageBalanceBounds && storageBalanceBounds.min) {
          const amount = storageBalanceBounds.min;
          const state = JSON.parse(
            window.localStorage.getItem("near-staking_wallet_auth_key")
          );
          const publicKey =
            state && state.allKeys && state.allKeys.length > 0
              ? state.allKeys[0]
              : undefined;
          if (publicKey) {
            const signerPublicKey = PublicKey.fromString(publicKey);
            const accessKey = await provider.query(
              `access_key/${account}/${publicKey.toString()}`,
              ""
            );
            const recentBlockHash = nearApi.utils.serialize.base_decode(
              accessKey.block_hash
            );
            const tx1 = nearApi.transactions.createTransaction(
              account,
              signerPublicKey,
              tokenContract.contractId,
              ++accessKey.nonce,
              [
                nearApi.transactions.functionCall(
                  "storage_deposit",
                  Buffer.from(
                    JSON.stringify({
                      account_id: account,
                      registration_only: true,
                    })
                  ),
                  STORAGE_DEPOSIT_GAS,
                  amount
                ),
              ],
              recentBlockHash
            );
            const tx2 = nearApi.transactions.createTransaction(
              account,
              signerPublicKey,
              poolContract.contractId,
              ++accessKey.nonce,
              [
                nearApi.transactions.functionCall(
                  "claim",
                  Buffer.from(
                    JSON.stringify({
                      token_id: rewards.item.token_id,
                    })
                  ),
                  FARMING_CLAIM_GAS,
                  FARMING_CLAIM_YOCTO
                ),
              ],
              recentBlockHash
            );
            window.walletConnection.requestSignTransactions({
              transactions: [tx1, tx2],
            });
          }
        }
      }
    }
  };*/

  /*const handleLogout = () => {
    window.walletConnection.signOut();
    document.location.reload();
  };*/

  const [showLockupOrOwner, setShowLockupOrOwner] = useState("owner");

  const handleShowOwner = () => {
    setShowLockupOrOwner("owner");
  };

  const handleShowLockup = () => {
    if (lockupExists) {
      setShowLockupOrOwner("lockup");
    }
  };

  const message = ` Rewards and transactions data is updated every 30
                              minutes, if you see a negative rewards, or
                              unexpectedly high, please wait and check again
                              later; if you still see the error, please report
                              at 
                              <a
                                class="message-link" 
                                underline="hover"
                                target="_blank"
                                href="https://discord.gg/FVaG47JWNZ"
                              >
                                https://discord.gg/FVaG47JWNZ
                              </a>`;

  return (
    <div>
      <div className={classes.root}>
        <div className={classes.homeView}>
          <CssBaseline>
            <Box>
              <Navbar />
              <TopBanner />
              {ownerAccountExists ? (
                <Container
                  maxWidth="lg"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 32,
                    height: "100%",
                    width: "100%",
                    paddingTop: "1rem",
                    paddingBottom: "2rem",
                  }}
                >
                  <Grid container spacing={1}>
                    <Grid item xs={12}>
                      <Card className={classes.card}>
                        <Box p={2}>
                          <Grid
                            container
                            spacing={2}
                            style={{ marginBottom: 8 }}
                          >
                            <Grid item>
                              <Grid item>
                                <Typography variant="h6" component="span">
                                  <span className="cellHeader">
                                    owner account
                                  </span>
                                </Typography>
                              </Grid>
                              <Grid item>
                                <Typography> {accountMonitor}</Typography>
                              </Grid>
                              {ownerAccountDetails?.deletedAtBlockTimestamp && (
                                <Grid item>
                                  <Grid item>
                                    <Typography variant="h6" component="span">
                                      <span className="cellHeader">
                                        Deleted At
                                      </span>
                                    </Typography>
                                    <Grid item>
                                      {moment(
                                        ownerAccountDetails.deletedAtBlockTimestamp
                                      ).format("MMMM DD, YYYY [at] h:mm:ssa")}
                                    </Grid>
                                  </Grid>
                                  <Grid item>
                                    <Typography variant="h6" component="span">
                                      <span className="cellHeader">
                                        Deleted By Transaction
                                      </span>
                                    </Typography>
                                    <Grid
                                      container
                                      wrap="nowrap"
                                      spacing={2}
                                      alignItems="center"
                                    >
                                      <Grid item xs zeroMinWidth>
                                        <Typography noWrap component="div">
                                          {
                                            ownerAccountDetails.deletedByTransactionHash
                                          }
                                        </Typography>
                                      </Grid>
                                      <Grid item xs={2}>
                                        <CopyToClipboard
                                          text={
                                            ownerAccountDetails.deletedByTransactionHash
                                          }
                                        >
                                          <IconButton size="small">
                                            <FilterNoneIcon
                                              className="cellHeader"
                                              fontSize="small"
                                            />
                                          </IconButton>
                                        </CopyToClipboard>
                                      </Grid>
                                    </Grid>
                                  </Grid>
                                </Grid>
                              )}
                            </Grid>
                            <Grid
                              item
                              xs
                              direction="column"
                              style={{ maxWidth: "100%" }}
                            >
                              <Typography variant="h6" component="span">
                                <span className="cellHeader">your lockup:</span>
                              </Typography>
                              <Grid
                                container
                                wrap="nowrap"
                                spacing={2}
                                alignItems="center"
                              >
                                <Grid item xs zeroMinWidth>
                                  <Typography noWrap component="div">
                                    {lockupExists
                                      ? lockupAccountMonitor
                                      : "none"}
                                  </Typography>
                                </Grid>
                                {lockupExists && (
                                  <Grid item xs={2}>
                                    <CopyToClipboard
                                      text={lockupAccountMonitor}
                                    >
                                      <IconButton size="small">
                                        <FilterNoneIcon
                                          className="cellHeader"
                                          fontSize="small"
                                        />
                                      </IconButton>
                                    </CopyToClipboard>
                                  </Grid>
                                )}
                              </Grid>
                            </Grid>
                          </Grid>
                          {isFirefox ? (
                            <Box xs={12} pt={2} pb={2}>
                              <Alert
                                severity="warning"
                                variant="outlined"
                                style={{ textTransform: "uppercase" }}
                              >
                                Stake monitoring is currently not supported on
                                Firefox, please use another browser!
                              </Alert>
                            </Box>
                          ) : null}
                          <Box>
                            {!isMobile ? (
                              <>
                                {!isReadMessage && (
                                  <Box className={classes.alert}>
                                    <Alert
                                      icon={false}
                                      onClose={() =>
                                        mutationCtx.updateConfig({
                                          isReadMessage: true,
                                        })
                                      }
                                      severity=""
                                    >
                                      <Box
                                        variant="body2"
                                        component="span"
                                        align="justify"
                                        sx={{ color: "#FFF" }}
                                        dangerouslySetInnerHTML={{
                                          __html: message,
                                        }}
                                      />
                                    </Alert>
                                  </Box>
                                )}
                              </>
                            ) : (
                              <>
                                {!isReadMessage && (
                                  <Box className={classes.alert}>
                                    <Alert
                                      icon={false}
                                      severity=""
                                      onClose={() =>
                                        mutationCtx.updateConfig({
                                          isReadMessage: true,
                                        })
                                      }
                                    >
                                      <MoreTextMessage
                                        lines={2}
                                        message={message}
                                      />
                                    </Alert>
                                  </Box>
                                )}
                              </>
                            )}
                          </Box>
                          <br />
                          <Divider />
                          <Box>
                            <Typography
                              align="right"
                              variant="body2"
                              className={classes.cellTitle}
                            >
                              the pricing information is kindly provided by{" "}
                              <Link
                                underline="hover"
                                color="inherit"
                                target="_blank"
                                rel="nofollow"
                                href="https://www.coingecko.com/en/api_terms"
                              >
                                CoinGecko
                              </Link>
                            </Typography>
                          </Box>
                        </Box>
                      </Card>
                    </Grid>
                  </Grid>

                  {/* ----------------------------------- Temporary farm rewards ------------------------------- */}
                  {/*{fRewards !== null && fRewards.length > 0 && (
                    <Grid container spacing={1}>
                      <Card className={classes.card}>
                        <CardContent>
                          {!window.walletConnection.isSignedIn() ? (
                            <Box
                              display="flex"
                              alignItems="center"
                              justifyContent="center"
                              pt={1}
                              pb={1}
                            >
                              <Button
                                variant="contained"
                                size="small"
                                disableElevation
                                className={[
                                  classes.containedButton,
                                  classes.button,
                                ].join(" ")}
                                onClick={() => setShowConnectWallet(true)}
                              >
                                Login to claim
                              </Button>
                            </Box>
                          ) : (
                            <Box
                              display="flex"
                              alignItems="center"
                              justifyContent="center"
                              pt={1}
                              pb={1}
                            >
                              <Button
                                variant="contained"
                                size="small"
                                disableElevation
                                className={[
                                  classes.containedButton,
                                  classes.button,
                                ].join(" ")}
                                onClick={handleLogout}
                              >
                                Logout
                              </Button>
                            </Box>
                          )}
                          <Grid container spacing={1}>
                            {fRewards &&
                              fRewards
                                .sort((a, b) => (a.name > b.name ? 1 : -1))
                                .map((item, key) =>
                                  item["unclaimed_reward_balance"] !== 0 &&
                                  item["decimals"] !== 0 ? (
                                    <Grid
                                      item
                                      xs={12}
                                      lg={4}
                                      key={"poolKey-" + item.pool_id}
                                    >
                                      <Box p={2}>
                                        <Box
                                          display="flex"
                                          justifyContent="space-between"
                                        >
                                          <Typography
                                            variant="h6"
                                            style={{ display: "flex", gap: 8 }}
                                          >
                                            {item["icon"] ? (
                                              <>
                                                <img
                                                  alt=""
                                                  src={item["icon"]}
                                                  width={32}
                                                  height={32}
                                                />{" "}
                                              </>
                                            ) : null}
                                            {new Decimal(
                                              item["unclaimed_reward_balance"]
                                            )
                                              .div(
                                                Decimal.pow(
                                                  10,
                                                  item["decimals"]
                                                )
                                              )
                                              .toFixed(5)
                                              .toString()
                                              .replace(
                                                /\B(?=(\d{3})+(?!\d))/g,
                                                ""
                                              )}{" "}
                                            {item["symbol"]
                                              ? item["symbol"]
                                              : item["name"]}
                                          </Typography>
                                          <Button
                                            variant="contained"
                                            size="small"
                                            disableElevation
                                            disabled={
                                              Number(
                                                item["unclaimed_reward_balance"]
                                              ) === 0 ||
                                              !window.walletConnection.isSignedIn()
                                            }
                                            className={[
                                              classes.containedButton,
                                              classes.button,
                                            ].join(" ")}
                                            onClick={() =>
                                              handleClaim({ item })
                                            }
                                          >
                                            Claim
                                          </Button>
                                        </Box>
                                      </Box>
                                    </Grid>
                                  ) : null
                                )}
                          </Grid>
                          <Box p={2}>
                            <Typography
                              align="center"
                              variant="body2"
                              className={classes.cellTitle}
                            >
                              Refresh the page to receive updates
                            </Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  )}*/}

                  {/* ------------------------------------------------------------------------------------------ */}

                  {accountPools !== null ? null : <Loading />}
                  <Grid container spacing={1}>
                    <Grid item xs={12}>
                      <Card className={classes.card}>
                        <Box>
                          <Box>
                            <TableContainer
                              component={Paper}
                              elevation={0}
                              className={classes.table}
                              style={{
                                display: "flex",
                                flex: 1,
                                maxWidth: "100%",
                              }}
                            >
                              <Table
                                style={{
                                  display: "flex",
                                  flex: 1,
                                  maxWidth: "100%",
                                }}
                              >
                                <TableBody
                                  style={{
                                    display: "flex",
                                    flex: 1,
                                    maxWidth: "100%",
                                  }}
                                >
                                  <TableRow
                                    style={{
                                      display: "flex",
                                      flex: 1,
                                      maxWidth: "100%",
                                    }}
                                  >
                                    <TableCell
                                      style={{
                                        display: "flex",
                                        flex: 1,
                                        maxWidth: "100%",
                                      }}
                                    >
                                      <Grid
                                        container
                                        spacing={1}
                                        alignItems="center"
                                        justifyContent="space-between"
                                      >
                                        {!isMobile && (
                                          <Grid item md={6} lg={8}>
                                            {accountPools !== null &&
                                              accountPools.length > 0 &&
                                              currentPool !== null && (
                                                <Tabs
                                                  id="pool-tabs"
                                                  value={currentPool}
                                                  onChange={onTabChangeHandle}
                                                  indicatorColor="primary"
                                                  textColor="primary"
                                                  variant="scrollable"
                                                  scrollButtons="auto"
                                                  aria-label="scrollable auto tabs example"
                                                  TabIndicatorProps={{
                                                    style: {
                                                      display: "none",
                                                    },
                                                  }}
                                                  className={classes.tabs}
                                                >
                                                  {accountPools.map((item) => (
                                                    <Tab
                                                      key={"tabKey-" + item._id}
                                                      label={item._id}
                                                    />
                                                  ))}
                                                </Tabs>
                                              )}
                                          </Grid>
                                        )}
                                        <Grid
                                          item
                                          style={{ display: "flex" }}
                                          xs={12}
                                          sm={12}
                                          lg={4}
                                        >
                                          <Box className={classes.filterBox}>
                                            <span
                                              className={classes.datePeriod}
                                            >
                                              Period
                                            </span>
                                            <Button
                                              id="filter-date-button"
                                              aria-controls={
                                                dateFilterMenuOpen
                                                  ? "filter-date-menu"
                                                  : undefined
                                              }
                                              aria-haspopup="true"
                                              aria-expanded={
                                                dateFilterMenuOpen
                                                  ? "true"
                                                  : undefined
                                              }
                                              variant="text"
                                              disableElevation
                                              className={classes.filterDateBtn}
                                              onClick={
                                                handleFilterDateRangeShow
                                              }
                                              endIcon={
                                                <KeyboardArrowDownIcon />
                                              }
                                            >
                                              <span
                                                className={classes.dateRange}
                                              >
                                                {dateFormat(
                                                  stateCtx.config.dateRange
                                                    .startDate,
                                                  "dd/mm/yy"
                                                )}{" "}
                                                -{" "}
                                                {dateFormat(
                                                  stateCtx.config.dateRange
                                                    .endDate
                                                    ? stateCtx.config.dateRange
                                                        .endDate
                                                    : Date.now(),
                                                  "dd/mm/yy"
                                                )}
                                              </span>
                                            </Button>
                                          </Box>
                                          <Dialog
                                            id="filter-date-menu"
                                            maxWidth="md"
                                            elevation={5}
                                            className={classes.menu}
                                            open={dateFilterMenuOpen}
                                            onClose={handleFilterDateRangeClose}
                                          >
                                            <Grid
                                              container
                                              alignItems="center"
                                              className={classes.menuContent}
                                            >
                                              <FilterStaticDateRange
                                                handleSave={
                                                  handleFilterDateRangeSave
                                                }
                                                handleClose={
                                                  handleFilterDateRangeClose
                                                }
                                              />
                                            </Grid>
                                          </Dialog>
                                        </Grid>
                                        {isMobile && (
                                          <Grid item xs={12} sm={12}>
                                            {accountPools !== null &&
                                              accountPools.length > 0 &&
                                              currentPool !== null && (
                                                <Select
                                                  fullWidth
                                                  disableUnderline
                                                  InputProps={{
                                                    "aria-label": "none",
                                                  }}
                                                  displayEmpty
                                                  className={classes.select}
                                                  variant="filled"
                                                  value={currentPool}
                                                  onChange={(e) =>
                                                    onTabChangeHandle(
                                                      e,
                                                      e.target.value
                                                    )
                                                  }
                                                >
                                                  {accountPools.map(
                                                    (item, index) => (
                                                      <MenuItem
                                                        key={
                                                          "menuItemKey-" +
                                                          item._id
                                                        }
                                                        value={index}
                                                      >
                                                        {item._id}
                                                      </MenuItem>
                                                    )
                                                  )}
                                                </Select>
                                              )}
                                          </Grid>
                                        )}
                                      </Grid>
                                    </TableCell>
                                  </TableRow>
                                </TableBody>
                              </Table>
                            </TableContainer>
                            <Box
                              display="flex"
                              className={classes.poolBtnGroup}
                            >
                              <Button
                                onClick={handleShowOwner}
                                disableElevation
                                variant={
                                  showLockupOrOwner === "owner"
                                    ? "contained"
                                    : "outlined"
                                }
                              >
                                Owner
                              </Button>
                              <Button
                                onClick={handleShowLockup}
                                disableElevation
                                variant={
                                  showLockupOrOwner === "lockup"
                                    ? "contained"
                                    : "outlined"
                                }
                                disabled={!lockupExists}
                              >
                                Lockup
                              </Button>
                            </Box>
                            {accountPools !== null &&
                            accountPools.length > 0 &&
                            currentPool !== null ? (
                              accountPools.map((item, key) => (
                                <TabPanel
                                  value={currentPool}
                                  key={"tabPanelKey-" + key}
                                  index={key}
                                >
                                  <Box key={key}>
                                    <Card
                                      id={"item-" + key}
                                      className={classes.card}
                                    >
                                      <CardContent>
                                        <TableBlock
                                          pool={item._id}
                                          accounts={Session.get("accountIds")}
                                          params={queryParams}
                                          params2={queryParams2}
                                          params3={queryParams3}
                                          totalParams={totalParams}
                                          totalParams2={totalParams2}
                                          totalParams3={totalParams3}
                                          showLockupOrOwner={showLockupOrOwner}
                                          lockupAccountMonitor={
                                            lockupAccountMonitor
                                          }
                                        />
                                      </CardContent>
                                    </Card>
                                  </Box>
                                </TabPanel>
                              ))
                            ) : (
                              <Box
                                display="flex"
                                alignItems="center"
                                justifyContent="center"
                                p={1}
                              >
                                <Alert icon={false} severity="warning">
                                  <Typography
                                    component="h5"
                                    className={classes.cellTitle}
                                    style={{ textAlign: "center" }}
                                  >
                                    Nothing is delegated to this pool from that
                                    account in the period selected, please
                                    change the period or select lockup to view
                                    lockup delegations.
                                  </Typography>
                                </Alert>
                              </Box>
                            )}
                          </Box>
                        </Box>
                      </Card>
                    </Grid>
                  </Grid>
                </Container>
              ) : (
                <div>
                  <Card>
                    {ownerAccountExists === null ? (
                      <Loading />
                    ) : (
                      <>
                        <Grid
                          container
                          spacing={0}
                          direction="column"
                          alignItems="center"
                          style={{ minHeight: "100vh" }}
                        >
                          <Grid style={{ marginTop: 30 }}>
                            <Alert
                              icon={false}
                              style={{ justifyContent: "center" }}
                              variant="outlined"
                              severity="error"
                            >
                              <Typography align="center">
                                Account {accountMonitor} does not exits
                              </Typography>
                            </Alert>
                          </Grid>
                        </Grid>
                      </>
                    )}
                  </Card>
                </div>
              )}
            </Box>
          </CssBaseline>
        </div>
      </div>
      <Footer />
      <ConnectWallet
        show={showConnectWallet}
        handleClose={setShowConnectWallet}
      />
      <Message show={showMessage} handleClose={setShowMessage} />
    </div>
  );
};

export default UserPage;
