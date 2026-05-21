import Box from "@material-ui/core/Box";
import {
  Button,
  Card,
  CardContent,
  Container,
  CssBaseline,
  FormControl,
  Grid,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  withStyles,
} from "@material-ui/core";
import Checkbox from "@material-ui/core/Checkbox";
import InputLabel from "@material-ui/core/InputLabel";
import ListItemIcon from "@material-ui/core/ListItemIcon";
import ListItemText from "@material-ui/core/ListItemText";
import Select from "@material-ui/core/Select";
import Footer from "./Footer";
import { makeStyles } from "@material-ui/core/styles";
import { Meteor } from "meteor/meteor";
import Navbar from "./Navbar";
import * as Papa from "papaparse";
import React, { useEffect, useState } from "react";
import { Session } from "meteor/session";
import { Tracker } from "meteor/tracker";
import { useAccountBalances } from "../../hooks/useAccountBalances";
import { useFungibleTokens } from "../../hooks/useFungibleTokens";
import { useGlobalState } from "../../container";
import Loading from "./Loading";
import TopBanner from "../components/Banners/TopBanner";

const ERR_MESSAGE = "Unexpected error, try again later";

const AccountBalancesContainer = () => {
  const stateCtx = useGlobalState();
  const [rows, setRows] = useState([]);
  const [balanceDate, setBalanceDate] = useState(
    new Date(Date.now() - 15 * 60 * 1000)
  );
  const [balanceTokens, setBalanceTokens] = useState([]);
  const [balanceAccounts, setBalanceAccounts] = useState([]);
  const [isLoadingRows, setIsLoadingRows] = useState(false);
  const { balances, isBalancesReady } = useAccountBalances();

  useEffect(() => {
    if (isBalancesReady && balances) {
      setRows(balances);
    }
    return () => {};
  }, [isBalancesReady, balances]);

  useEffect(() => {
    setIsLoadingRows(Session.get("isLoadingRows"));
  }, [Session.get("isLoadingRows")]);

  const { ftTokens } = useFungibleTokens();

  const useStyles = makeStyles((theme) => ({
    root: {
      flexGrow: 1,
      "& > .fa": {
        margin: theme.spacing(2),
      },
    },
    card: {
      width: "100%",
      borderRadius: 16,
      marginTop: theme.spacing(1),
      marginBottom: theme.spacing(1),
    },
    table: {
      width: "100%",
      borderRadius: "16px",
      background: theme.palette.type === "light" ? "#f5f5f5" : "#202839",
      minWidth: 200,
    },
    grid: {
      marginTop: 10,
    },
    tableGrid: {
      marginTop: 15,
      marginBottom: 12,
      "& .MuiGrid-item .MuiPaper-root .MuiTableContainer-root": {},
    },
    formItem: {
      marginBottom: 10,
    },
    tokenSelector: {
      [theme.breakpoints.down("sm")]: {
        fontSize: 12,
      },
      width: 400,
      marginBottom: theme.spacing(1),
    },
    textField: {
      width: 200,
    },
    accountsField: {
      width: 400,
    },
    btnGroup: {
      gap: theme.spacing(1),
      paddingTop: 0,
      paddingBottom: theme.spacing(1),
      paddingLeft: theme.spacing(3),
      paddingRight: theme.spacing(3),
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
    line: {
      width: "100%",
      borderTop:
        stateCtx.config.darkMode === "light"
          ? "1px solid #f5f5f5"
          : "1px solid #0d121e",
      marginTop: 16,
    },
    tableCellText: {
      color: theme.palette.table.cell.main,
    },
  }));
  const classes = useStyles();

  const StyledTableCell = withStyles((theme) => ({
    head: {
      color:
        theme.palette.type === "light"
          ? theme.palette.common.black
          : theme.palette.common.white,
      padding: theme.spacing(2),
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

  const handleDateChange = (event) => {
    event.preventDefault();
    const value = event.target.value;
    if (value) {
      setBalanceDate(
        new Date(
          Date.UTC(
            value.substring(0, 4),
            value.substring(5, 7) - 1,
            value.substring(8, 10),
            value.substring(11, 13),
            value.substring(14, 16),
            value.substring(17, 19)
          )
        )
      );
    }
  };
  const handleTokenChange = (event) => {
    const value = event.target.value;
    if (value[value.length - 1] === "all") {
      setBalanceTokens(
        balanceTokens.length === ftTokens.length
          ? []
          : Array.isArray(ftTokens)
          ? ftTokens.map((x) => x.symbol)
          : []
      );
      return;
    }
    setBalanceTokens(value);
  };
  const handleAccountsChange = (event) => {
    const accountIds = event.target.value.split("\n").filter((a) => a);
    setBalanceAccounts(accountIds);
  };

  const handleSubmit = () => {
    if (balanceDate && balanceTokens && balanceAccounts.length > 0) {
      Session.set("balanceAccounts", balanceAccounts);
      Session.set("balanceDate", balanceDate.toISOString());
      Session.set("balanceTokens", balanceTokens);
    }
  };

  const handleExport = () => {
    if (rows.length > 0) {
      let data = [];
      let fields = [];
      rows.forEach(function (r) {
        fields = [
          "Account",
          "Lockup",
          "Balance",
          "Liquid Balance",
          "Locked Balance",
          "Lockup Terms",
          "Pool",
          "Staked Balance",
          "Unstaked Balance",
        ];
        let row = [
          r.id,
          r.lockupAccountId ? r.lockupAccountId : "",
          r.balance ? (r.balance === "unknown" ? ERR_MESSAGE : r.balance + " Ⓝ") : "",
          r.liquidBalance ? (r.liquidBalance === "unknown" ? ERR_MESSAGE : r.liquidBalance + " Ⓝ") : "",
          r.lockedBalance ? (r.lockedBalance === "unknown" ? ERR_MESSAGE : r.lockedBalance + " Ⓝ") : "",
          r.lockupTerms.text ? r.lockupTerms.text : "",
          "",
          "",
          "",
        ];
        r.ftBalances.forEach(function (b) {
          fields.push(b.symbol);
          row.push(b.ftBalance);
        });
        data.push(row);
        r.staking.forEach(function (s) {
          data.push([r.id, "", "", "", "", "", s.pool, s.staked, s.unstaked]);
        });
      });
      let csv = Papa.unparse({
        fields: fields,
        data: data,
      });
      downloadCsv(csv);
    }
  };

  const downloadCsv = (csv) => {
    let blob = new Blob([csv]);
    let a = window.document.createElement("a");
    a.href = window.URL.createObjectURL(blob, { type: "text/plain" });
    a.download = "balances.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const MenuProps = {
    PaperProps: {
      style: {
        maxHeight: 500,
        width: 250,
      },
    },
    getContentAnchorEl: null,
    anchorOrigin: {
      vertical: "bottom",
      horizontal: "center",
    },
    transformOrigin: {
      vertical: "top",
      horizontal: "center",
    },
    variant: "menu",
  };

  return (
    <div className={classes.root}>
      {isLoadingRows ? <Loading /> : null}
      <Grid container direction="row" className={classes.grid}>
        <Grid item xs>
          <Card elevation={0} className={classes.card}>
            <CardContent>
              <Grid container direction="row" className={classes.grid}>
                <Grid item xs>
                  <Box
                    display="flex"
                    flexDirection="row"
                    width="100%"
                    alignItems="center"
                    justifyContent="space-between"
                    pl={3}
                    pr={3}
                    pb={1}
                    pt={1}
                  >
                    <Box>
                      <FormControl fullWidth className={classes.formItem}>
                        <TextField
                          id="datetime-local"
                          label="Choose date [GMT+0]"
                          type="datetime-local"
                          defaultValue={balanceDate.toISOString().slice(0, 19)}
                          className={classes.textField}
                          InputLabelProps={{
                            shrink: true,
                          }}
                          onChange={handleDateChange}
                        />
                      </FormControl>
                      <FormControl fullWidth className={classes.formItem}>
                        <InputLabel id="mutiple-select-label">
                          Choose token
                        </InputLabel>
                        <Select
                          id="selectToken"
                          labelId="mutiple-select-label"
                          multiple
                          value={balanceTokens}
                          onChange={handleTokenChange}
                          renderValue={(balanceTokens) =>
                            balanceTokens.join(", ")
                          }
                          MenuProps={MenuProps}
                          className={classes.tokenSelector}
                        >
                          <MenuItem value="all">
                            <ListItemIcon>
                              <Checkbox
                                color="primary"
                                checked={
                                  ftTokens.length > 0 &&
                                  balanceTokens.length === ftTokens.length
                                }
                                indeterminate={
                                  balanceTokens.length > 0 &&
                                  balanceTokens.length < ftTokens.length
                                }
                              />
                            </ListItemIcon>
                            <ListItemText primary="Select All" />
                          </MenuItem>
                          {ftTokens.map((option) => (
                            <MenuItem key={option.symbol} value={option.symbol}>
                              <ListItemIcon>
                                <Checkbox
                                  color="primary"
                                  checked={
                                    balanceTokens.indexOf(option.symbol) > -1
                                  }
                                />
                              </ListItemIcon>
                              <ListItemText primary={option.symbol} />
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      <FormControl fullWidth className={classes.formItem}>
                        <TextField
                          id="account-ids"
                          label="Account IDs"
                          multiline
                          minRows={4}
                          defaultValue=""
                          variant="filled"
                          className={classes.accountsField}
                          onChange={handleAccountsChange}
                        />
                      </FormControl>
                    </Box>
                  </Box>
                  <Box display="flex" className={classes.btnGroup}>
                    <Button
                      onClick={handleSubmit}
                      disableElevation
                      variant="contained"
                    >
                      Submit
                    </Button>
                    <Button
                      onClick={handleExport}
                      disableElevation
                      variant="outlined"
                    >
                      Export
                    </Button>
                  </Box>
                  <Box display="block" className={classes.line}>
                    <Card elevation={0}>
                      <CardContent>
                        <Box
                          display="flex"
                          flexDirection="row"
                          width="100%"
                          alignItems="center"
                          justifyContent="space-between"
                          pl={3}
                          pr={3}
                        >
                          <Grid
                            container
                            direction="row"
                            spacing={0}
                            className={classes.tableGrid}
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
                                      <StyledTableCell style={{ width: "11%" }}>
                                        Account
                                      </StyledTableCell>
                                      <StyledTableCell style={{ width: "18%" }}>
                                        Lockup
                                      </StyledTableCell>
                                      <StyledTableCell style={{ width: "11%" }}>
                                        Balance
                                      </StyledTableCell>
                                      <StyledTableCell style={{ width: "11%" }}>
                                        Liquid Balance
                                      </StyledTableCell>
                                      <StyledTableCell style={{ width: "11%" }}>
                                        Locked Balance
                                      </StyledTableCell>
                                      <StyledTableCell style={{ width: "20%" }}>
                                        Lockup Terms
                                      </StyledTableCell>
                                      <StyledTableCell style={{ width: "18%" }}>
                                        Balance FT
                                      </StyledTableCell>
                                    </StyledTableRow>
                                  </TableHead>
                                  <TableBody>
                                    {rows.map((row) => (
                                      <React.Fragment key={row.id}>
                                        <StyledTableRow>
                                          <StyledTableCell
                                            className={classes.tableCellText}
                                          >
                                            {row.id}
                                          </StyledTableCell>
                                          <StyledTableCell
                                            className={classes.tableCellText}
                                          >
                                            {row.lockupAccountId
                                              ? row.lockupAccountId.substring(
                                                  0,
                                                  4
                                                ) +
                                                "..." +
                                                row.lockupAccountId.substring(
                                                  36
                                                )
                                              : null}
                                          </StyledTableCell>
                                          <StyledTableCell
                                            className={classes.tableCellText}
                                          >
                                            {row.balance ?
                                              (row.balance === "unknown" ?
                                                ERR_MESSAGE :
                                                row.balance + " Ⓝ") :
                                              ""}
                                          </StyledTableCell>
                                          <StyledTableCell
                                            className={classes.tableCellText}
                                          >
                                            {row.liquidBalance ?
                                              (row.liquidBalance === "unknown" ?
                                                ERR_MESSAGE :
                                                row.liquidBalance + " Ⓝ") :
                                              ""}
                                          </StyledTableCell>
                                          <StyledTableCell
                                            className={classes.tableCellText}
                                          >
                                            {row.lockedBalance ?
                                              (row.lockedBalance === "unknown" ?
                                                ERR_MESSAGE :
                                                row.lockedBalance + " Ⓝ") :
                                              ""}
                                          </StyledTableCell>
                                          <StyledTableCell
                                            className={classes.tableCellText}
                                          >
                                            {row.lockupTerms.text ? (
                                              <Tooltip
                                                title={row.lockupTerms.text}
                                              >
                                                <Box>
                                                  {
                                                    row.lockupTerms
                                                      .lockupReleaseStartDate
                                                  }
                                                </Box>
                                              </Tooltip>
                                            ) : null}
                                          </StyledTableCell>
                                          <StyledTableCell
                                            className={classes.tableCellText}
                                          >
                                            {row.ftBalances.map((ftBalance) => (
                                              <Box key={ftBalance.symbol}>
                                                {ftBalance.ftBalance}{" "}
                                                {ftBalance.symbol}
                                              </Box>
                                            ))}
                                          </StyledTableCell>
                                        </StyledTableRow>
                                        {row.staking.length > 0 ? (
                                          <StyledTableRow>
                                            <StyledTableCell colSpan={7}>
                                              <Table responsiveSm>
                                                <TableHead>
                                                  <StyledTableRow>
                                                    <StyledTableCell
                                                      style={{ width: "40%" }}
                                                    >
                                                      Account
                                                    </StyledTableCell>
                                                    <StyledTableCell
                                                      style={{ width: "40%" }}
                                                    >
                                                      Pool
                                                    </StyledTableCell>
                                                    <StyledTableCell
                                                      style={{ width: "10%" }}
                                                    >
                                                      Staked
                                                    </StyledTableCell>
                                                    <StyledTableCell
                                                      style={{ width: "10%" }}
                                                    >
                                                      Unstaked
                                                    </StyledTableCell>
                                                  </StyledTableRow>
                                                </TableHead>
                                                <TableBody>
                                                  {row.staking.map(
                                                    (staking) => (
                                                      <StyledTableRow
                                                        key={
                                                          staking.accountId +
                                                          "@" +
                                                          staking.pool
                                                        }
                                                      >
                                                        <StyledTableCell
                                                          className={
                                                            classes.tableCellText
                                                          }
                                                        >
                                                          {staking.accountId.slice(
                                                            -12
                                                          ) === ".lockup.near"
                                                            ? staking.accountId.substring(
                                                                0,
                                                                4
                                                              ) +
                                                              "..." +
                                                              staking.accountId.substring(
                                                                36
                                                              )
                                                            : staking.accountId}
                                                        </StyledTableCell>
                                                        <StyledTableCell
                                                          className={
                                                            classes.tableCellText
                                                          }
                                                        >
                                                          {staking.pool}
                                                        </StyledTableCell>
                                                        <StyledTableCell
                                                          className={
                                                            classes.tableCellText
                                                          }
                                                        >
                                                          {staking.staked &&
                                                          Number(
                                                            staking.staked
                                                          ) !== 0
                                                            ? staking.staked
                                                            : "0"}
                                                        </StyledTableCell>
                                                        <StyledTableCell
                                                          className={
                                                            classes.tableCellText
                                                          }
                                                        >
                                                          {staking.unstaked &&
                                                          Number(
                                                            staking.unstaked
                                                          ) !== 0
                                                            ? staking.unstaked
                                                            : "0"}
                                                        </StyledTableCell>
                                                      </StyledTableRow>
                                                    )
                                                  )}
                                                </TableBody>
                                              </Table>
                                            </StyledTableCell>
                                          </StyledTableRow>
                                        ) : null}
                                      </React.Fragment>
                                    ))}
                                  </TableBody>
                                </Table>
                              </TableContainer>
                            </Grid>
                          </Grid>
                        </Box>
                      </CardContent>
                    </Card>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </div>
  );
};

const AccountBalances = () => {
  const useStyles = makeStyles((theme) => ({
    top: {
      backgroundColor: theme.palette.type === "light" ? "#f5f5f5" : "#0d121e",
    },
    root: {
      minHeight: "70vh",
      marginTop: 0,
      marginBottom: 15,
    },
  }));
  const classes = useStyles();

  Tracker.autorun(() => {
    if (Session.get("balanceDate") && Session.get("balanceTokens")) {
      Session.set("isLoadingRows", true);
      const accountBalancesHandle = Meteor.subscribe("FTAccountBalances", {
        account_ids: Session.get("balanceAccounts")
          ? Session.get("balanceAccounts")
          : [],
        timestamp: Session.get("balanceDate"),
        symbols: Session.get("balanceTokens"),
      });
      Tracker.autorun(() => {
        const isAccountBalancesReady = accountBalancesHandle.ready();
        setTimeout(() => {
          Session.set("accountBalancesReady", isAccountBalancesReady);
          if (isAccountBalancesReady) {
            accountBalancesHandle.stop();
            Session.set("isLoadingRows", false);
          }
        }, 0);
      });
    }
  });

  return (
    <div className={classes.top}>
      <CssBaseline>
        <Navbar />
        <TopBanner />
        <Container maxWidth="lg" className={classes.root}>
          <Grid container direction="row">
            <Grid item xs={12}>
              <AccountBalancesContainer />
            </Grid>
          </Grid>
        </Container>
      </CssBaseline>
      <Footer />
    </div>
  );
};

export default AccountBalances;
