import React, { useEffect } from "react";
import { Meteor } from "meteor/meteor";
import { useState } from "react";
import { useGlobalState } from "../../../container";
import { useValidatorPools } from "../../../hooks/useValidatorPools";
import { ReactiveDict } from "meteor/reactive-dict";
import { Tracker } from "meteor/tracker";
import { Session } from "meteor/session";
import {
  Box,
  Card,
  CardContent,
  Container,
  Grid,
  MenuItem,
  Paper,
  Select,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  withStyles,
} from "@material-ui/core";
import { isFirefox, isMobile } from "react-device-detect";
import { Alert } from "@material-ui/lab";
import UserAccountMonitor from "./UserAccountMonitor";
import TabPanel from "../TabPanel/TabPanel";
import { sha256 } from "js-sha256";
import LoadingData from "../Loader/LoadingData";
import { useStyles } from "../styles/account-monitor-container.styles";
import { useDelegatorsPage } from "../../../hooks/useDelegatorsPage";
import { useDelegatorTotals } from "../../../hooks/useDelegatorTotals";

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

let dateFormat = require("dateformat");
const yoctoNEAR = 1000000000000000000000000;

const accountToLockup = (accountId) => {
  return sha256(Buffer.from(accountId)).toString("hex").slice(0, 40);
};

const AccountMonitorContainer = () => {
  const stateCtx = useGlobalState();
  const accountMonitor = stateCtx.config.accountMonitor;
  const lockupAccountMonitor =
    accountToLockup(stateCtx.config.accountMonitor) + ".lockup.near";
  const [accountPools, setAccountPools] = useState([]);
  const [currentPool, setCurrentPool] = useState(null);
  const [isUserDataReady, setIsUserDataReady] = useState(false);

  function onTabChangeHandle(event, value) {
    setCurrentPool(value);
  }

  const queryParams = new ReactiveDict();
  const totalParams = new ReactiveDict();

  Tracker.autorun(() => {
    if (!Session.get("accountIds")) {
      Session.set("accountIds", [accountMonitor, lockupAccountMonitor]);
    }

    if (Object.keys(totalParams.all()).length > 0) {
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

    if (Object.keys(queryParams.all()).length > 0) {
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
  });

  const { pools, isPoolsLoading } = useValidatorPools(
    Session.get("accountIds")
  );

  useEffect(() => {
    if (!isPoolsLoading && pools && pools.length > 0) {
      setAccountPools(pools);
      setCurrentPool(0);
    }
    if (!isPoolsLoading && pools.length === 0) {
      setIsUserDataReady(true);
    }
    return () => {};
  }, [isPoolsLoading, pools]);

  const classes = useStyles();

  const TableContent = ({ item, id, cnt }) => {
    const [page, setPage] = React.useState(0);
    const [rowsPerPage, setRowsPerPage] = React.useState(4);
    const [summary, setSummary] = React.useState(0);
    const [rows, setRows] = React.useState([]);

    const { delegatorTotals, isDelegatorTotalsReady } = useDelegatorTotals(
      accountMonitor,
      item
    );
    const { delegators, isDelegatorsReady } = useDelegatorsPage(
      accountMonitor,
      item
    );

    useEffect(() => {
      queryParams.set(accountMonitor + "@" + item, {
        account_id: accountMonitor,
        pool_id: item,
        page: page,
        page_size: rowsPerPage,
        sorting: {
          field: "epoch",
          sort: "desc",
        },
      });
      return () => {};
    }, [accountMonitor, item, page, rowsPerPage]);

    useEffect(() => {
      totalParams.set(accountMonitor + "@" + item, {
        account_id: accountMonitor,
        pool_id: item,
      });
      return () => {};
    }, [item]);

    useEffect(() => {
      if (isDelegatorsReady && delegators) {
        if (delegators.length > 0 && delegators[0].rows.length > 0) {
          setRows(delegators[0].rows);
        }
        if (!isUserDataReady && id === currentPool) {
          setIsUserDataReady(true);
        }
      }
      return () => {};
    }, [delegators, isDelegatorsReady, currentPool]);

    useEffect(() => {
      if (
        isDelegatorTotalsReady &&
        delegatorTotals &&
        delegatorTotals.length > 0
      ) {
        setSummary(delegatorTotals[0].rowCount);
      }
      return () => {};
    }, [delegatorTotals, isDelegatorTotalsReady]);

    const handleChangePage = (event, newPage) => {
      setPage(newPage);
    };

    const handleChangeRowsPerPage = (event) => {
      setRowsPerPage(parseInt(event.target.value, 10));
      setPage(0);
    };

    return (
      <>
        {rows.length > 0 ? (
          <>
            <TableBody>
              {rows.map((item2, key2, array2) => (
                <StyledTableRow id={"tbl-" + key2} key={key2}>
                  <StyledTableCell className={classes.tableCellText}>
                    {item2.blockHeight} /{" "}
                    {dateFormat(item2.blockTimestamp, "yy-mm-dd")}
                  </StyledTableCell>
                  <StyledTableCell className={classes.tableCellText}>
                    {item2.account_id}
                  </StyledTableCell>
                  <StyledTableCell className={classes.tableCellText}>
                    {(item2.staked_balance / yoctoNEAR).toFixed(2)}
                  </StyledTableCell>
                  <StyledTableCell className={classes.tableCellText}>
                    {array2[key2 + 1] &&
                    array2[key2 + 1].account_id === item2.account_id
                      ? (
                          (item2.staked_balance -
                            array2[key2 + 1].staked_balance) /
                          yoctoNEAR
                        ).toFixed(2)
                      : 0}
                  </StyledTableCell>
                  <StyledTableCell className={classes.tableCellText}>
                    {(item2.unstaked_balance / yoctoNEAR).toFixed(2)}
                  </StyledTableCell>
                  <StyledTableCell className={classes.tableCellText}>
                    {item2.unstaked_balance < 10
                      ? "N/A"
                      : item2.can_withdraw
                      ? "Yes"
                      : "No"}
                  </StyledTableCell>
                </StyledTableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TablePagination
                rowsPerPageOptions={[]}
                colSpan={6}
                count={summary}
                rowsPerPage={rowsPerPage}
                page={page}
                SelectProps={{
                  inputProps: {
                    "aria-label": "rows per page",
                  },
                  native: true,
                }}
                onPageChange={handleChangePage}
                onRowsPerPageChange={handleChangeRowsPerPage}
              />
            </TableFooter>
          </>
        ) : null}
      </>
    );
  };

  return (
    <Grid container direction="row" className={classes.grid}>
      <Grid item xs={12}>
        <Card elevation={0} className={classes.card}>
          <CardContent>
            {isFirefox ? (
              <Grid item xs={12} alignContent="center" className={classes.grid}>
                <Alert
                  severity="warning"
                  variant="outlined"
                  style={{ textTransform: "uppercase" }}
                >
                  Stake monitoring is currently not supported on Firefox, please
                  use another browser!
                </Alert>
              </Grid>
            ) : null}
            <Grid container direction="row" className={classes.grid}>
              <Grid item xs={12}>
                <Card elevation={0} style={{ width: "100%" }}>
                  <CardContent>
                    <Container>
                      <UserAccountMonitor />
                    </Container>
                  </CardContent>
                </Card>
                <div className="clear-fix" />

                <Box mt={2}>
                  <Container maxWidth="lg">
                    {!isMobile ? (
                      <Grid item>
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
                    ) : (
                      <Grid item>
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
                                onTabChangeHandle(e, e.target.value)
                              }
                            >
                              {accountPools.map((item, index) => (
                                <MenuItem
                                  key={"menuItemKey-" + item._id}
                                  value={index}
                                >
                                  {item._id}
                                </MenuItem>
                              ))}
                            </Select>
                          )}
                      </Grid>
                    )}
                  </Container>
                </Box>

                <Box display="block" className={classes.line}>
                  {accountPools.map((item, key) => (
                    <TabPanel
                      value={currentPool}
                      key={"tabPanelKey-" + key}
                      index={key}
                    >
                      <Card elevation={0} key={key}>
                        <CardContent>
                          <Container>
                            <Grid
                              container
                              direction="row"
                              spacing={0}
                              className={classes.grid}
                            >
                              <Grid item xs>
                                <TableContainer
                                  component={Paper}
                                  elevation={0}
                                  className={classes.table}
                                >
                                  <Table responsiveSm>
                                    <TableHead>
                                      <StyledTableRow>
                                        <StyledTableCell>
                                          {item._id}
                                        </StyledTableCell>
                                        <StyledTableCell>
                                          Account
                                        </StyledTableCell>
                                        <StyledTableCell>
                                          Staked Balance
                                        </StyledTableCell>
                                        <StyledTableCell>
                                          Stake Change / Rewards
                                        </StyledTableCell>
                                        <StyledTableCell>
                                          Unstaked Balance
                                        </StyledTableCell>
                                        <StyledTableCell>
                                          Can Withdraw
                                        </StyledTableCell>
                                      </StyledTableRow>
                                    </TableHead>
                                    <TableContent
                                      item={item._id}
                                      key={key}
                                      id={key}
                                      cnt={accountPools.length}
                                    />
                                  </Table>
                                </TableContainer>
                              </Grid>
                            </Grid>
                          </Container>
                        </CardContent>
                      </Card>
                    </TabPanel>
                  ))}
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Grid>
      {!isUserDataReady ? <LoadingData /> : null}
    </Grid>
  );
};

export default AccountMonitorContainer;
