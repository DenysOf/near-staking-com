import {
  Box,
  Card,
  CardContent,
  FormControl,
  Grid,
  Link,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  TextField,
  Typography,
  withStyles,
} from "@material-ui/core";
import React, { useEffect, useState } from "react";
import { useGlobalMutation, useGlobalState } from "../../../container";
import { useCoinGeckoCurrencies } from "../../../hooks/useCoinGeckoCurrencies";
import { usePriceStats } from "../../../hooks/usePriceStats";
import ArrowDropDown from "@material-ui/icons/ArrowDropDown";
import ArrowDropUp from "@material-ui/icons/ArrowDropUp";
import { isMobile } from "react-device-detect";
import { useStyles } from "../styles/price-info.styles";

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

const PriceInfo = () => {
  const stateCtx = useGlobalState();
  const mutationCtx = useGlobalMutation();
  const { priceStats, isLoadingPriceStats } = usePriceStats();
  const { coinGeckoCurrencies, isLoadingCoinGeckoCurrencies } =
    useCoinGeckoCurrencies();
  const [currency, setCurrency] = useState([
    {
      text: "Select Currency",
      value: "",
    },
  ]);

  useEffect(() => {
    if (!isLoadingCoinGeckoCurrencies && coinGeckoCurrencies.currencies) {
      let a = [];
      coinGeckoCurrencies.currencies
        .sort((a, b) => (a >= b ? 1 : -1))
        .map((item, key) => {
          a.push({
            text: item.toString().toUpperCase(),
            value: item,
            checked: stateCtx.config.currency === item,
          });
        });
      setCurrency(a);
    }

    return () => {};
  }, [isLoadingCoinGeckoCurrencies]);

  const handleSelectChange = (event) => {
    mutationCtx.updateConfig({
      currency: event.target.value,
    });
  };

  const classes = useStyles();

  return (
    <div className={classes.root}>
      <Grid container direction="row" className={classes.grid}>
        <Grid item xs>
          <Card elevation={0} className={classes.card}>
            <CardContent>
              <Grid container direction="row" className={classes.grid}>
                <Grid item xs>
                  <TableContainer
                    component={Paper}
                    elevation={0}
                    className={classes.table}
                  >
                    {!isLoadingPriceStats &&
                    priceStats &&
                    stateCtx.config.currency ? (
                      <Box
                        display="flex"
                        flexDirection="row"
                        width="100%"
                        alignItems="center"
                        justifyContent="space-between"
                        pl={3}
                        pr={3}
                        pb={1}
                      >
                        <Box>
                          <span className={classes.cellTitle}>
                            NEAR/
                            {stateCtx.config.currency
                              ? stateCtx.config.currency
                                  .toString()
                                  .toUpperCase()
                              : null}
                          </span>
                          <br />
                          <Box display="flex" alignItems="baseline">
                            <Typography variant="h4">
                              {stateCtx.config.currency === "usd" ? "$" : null}
                              {stateCtx.config.currency === "eur" ? "€" : null}
                              {stateCtx.config.currency === "gbp" ? "£" : null}
                              {!isLoadingPriceStats && priceStats
                                ? priceStats.near_price_data.current_price[
                                    stateCtx.config.currency
                                  ]
                                : null}
                            </Typography>
                            <Box
                              display="flex"
                              alignItems="center"
                              className={
                                priceStats.near_price_data
                                  .price_change_percentage_24h_in_currency[
                                  stateCtx.config.currency
                                ] >= 0
                                  ? classes.priceChangeUp
                                  : classes.priceChangeDown
                              }
                            >
                              {priceStats.near_price_data
                                .price_change_percentage_24h_in_currency[
                                stateCtx.config.currency
                              ] >= 0
                                ? "+"
                                : ""}
                              {priceStats.near_price_data.price_change_percentage_24h_in_currency[
                                stateCtx.config.currency
                              ].toFixed(2) + "%"}
                              {priceStats.near_price_data
                                .price_change_percentage_24h_in_currency[
                                stateCtx.config.currency
                              ] >= 0 ? (
                                <ArrowDropUp />
                              ) : (
                                <ArrowDropDown />
                              )}
                            </Box>
                          </Box>
                        </Box>
                        <Box className={classes.mobileBox}>
                          <FormControl fullWidth>
                            <TextField
                              id="selectCurrency"
                              label={isMobile ? "Currency" : "Choose currency"}
                              value={stateCtx.config.currency}
                              defaultValue={""}
                              variant="filled"
                              size="small"
                              className={classes.currencySelector}
                              onChange={handleSelectChange}
                              select
                            >
                              {currency?.map((item) => {
                                return (
                                  <MenuItem key={item.value} value={item.value}>
                                    {item.text ?? item.value}
                                  </MenuItem>
                                );
                              })}
                            </TextField>
                          </FormControl>
                        </Box>
                      </Box>
                    ) : null}
                    <Table responsive="true">
                      <TableBody>
                        {!isLoadingPriceStats &&
                        priceStats &&
                        stateCtx.config.currency ? (
                          <StyledTableRow className={classes.mobileGrid}>
                            <StyledTableCell
                              className={classes.mobileGridCell}
                              pl={3}
                            >
                              <span className={classes.cellTitle}>
                                24h change
                              </span>
                              <Typography
                                variant="h6"
                                className={
                                  priceStats.near_price_data
                                    .price_change_24h_in_currency[
                                    stateCtx.config.currency
                                  ] >= 0
                                    ? ""
                                    : ""
                                }
                              >
                                {priceStats.near_price_data
                                  .price_change_24h_in_currency[
                                  stateCtx.config.currency
                                ] >= 0
                                  ? "+"
                                  : ""}
                                {priceStats.near_price_data.price_change_24h_in_currency[
                                  stateCtx.config.currency
                                ].toFixed(6)}
                              </Typography>
                            </StyledTableCell>
                            <StyledTableCell className={classes.mobileGridCell}>
                              <span className={classes.cellTitle}>ATH</span>
                              <Typography variant="h6" color="primary">
                                {stateCtx.config.currency === "usd"
                                  ? "$"
                                  : null}
                                {stateCtx.config.currency === "eur"
                                  ? "€"
                                  : null}
                                {stateCtx.config.currency === "gbp"
                                  ? "£"
                                  : null}
                                {!isLoadingPriceStats && priceStats
                                  ? priceStats.near_price_data.ath[
                                      stateCtx.config.currency
                                    ]
                                  : null}
                              </Typography>
                            </StyledTableCell>
                            <StyledTableCell className={classes.mobileGridCell}>
                              <span className={classes.cellTitle}>
                                24h high
                              </span>
                              <Typography variant="h6">
                                {stateCtx.config.currency === "usd"
                                  ? "$"
                                  : null}
                                {stateCtx.config.currency === "eur"
                                  ? "€"
                                  : null}
                                {stateCtx.config.currency === "gbp"
                                  ? "£"
                                  : null}
                                {!isLoadingPriceStats && priceStats
                                  ? priceStats.near_price_data.high_24h[
                                      stateCtx.config.currency
                                    ]
                                  : null}
                              </Typography>
                            </StyledTableCell>
                            <StyledTableCell className={classes.mobileGridCell}>
                              <span className={classes.cellTitle}>24h low</span>
                              <Typography variant="h6">
                                {stateCtx.config.currency === "usd"
                                  ? "$"
                                  : null}
                                {stateCtx.config.currency === "eur"
                                  ? "€"
                                  : null}
                                {stateCtx.config.currency === "gbp"
                                  ? "£"
                                  : null}
                                {!isLoadingPriceStats && priceStats
                                  ? priceStats.near_price_data.low_24h[
                                      stateCtx.config.currency
                                    ]
                                  : null}
                              </Typography>
                            </StyledTableCell>
                            <StyledTableCell className={classes.mobileGridCell}>
                              <span className={classes.cellTitle}>
                                Market Cap
                              </span>
                              <Typography variant="h6">
                                {stateCtx.config.currency === "usd"
                                  ? "$"
                                  : null}
                                {stateCtx.config.currency === "eur"
                                  ? "€"
                                  : null}
                                {stateCtx.config.currency === "gbp"
                                  ? "£"
                                  : null}
                                {!isLoadingPriceStats && priceStats
                                  ? priceStats.near_price_data.market_cap[
                                      stateCtx.config.currency
                                    ]
                                      .toFixed(0)
                                      .toString()
                                      .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                                  : null}
                              </Typography>
                            </StyledTableCell>
                            <StyledTableCell className={classes.mobileGridCell}>
                              <span className={classes.cellTitle}>Volume</span>
                              <Typography variant="h6">
                                {stateCtx.config.currency === "usd"
                                  ? "$"
                                  : null}
                                {stateCtx.config.currency === "eur"
                                  ? "€"
                                  : null}
                                {stateCtx.config.currency === "gbp"
                                  ? "£"
                                  : null}
                                {!isLoadingPriceStats && priceStats
                                  ? priceStats.near_price_data.total_volume[
                                      stateCtx.config.currency
                                    ]
                                      .toFixed(0)
                                      .toString()
                                      .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                                  : null}
                              </Typography>
                            </StyledTableCell>
                            <StyledTableCell className={classes.mobileGridCell}>
                              <span className={classes.cellTitle}>
                                Circulating Supply
                              </span>
                              <Typography variant="h6">
                                Ⓝ{" "}
                                {!isLoadingPriceStats && priceStats
                                  ? priceStats.near_price_data.circulating_supply
                                      .toFixed(0)
                                      .toString()
                                      .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                                  : null}
                              </Typography>
                            </StyledTableCell>
                          </StyledTableRow>
                        ) : null}
                      </TableBody>
                    </Table>
                    <Box
                      display="flex"
                      pl={3}
                      pr={3}
                      pt={2}
                      pb={2}
                      className={classes.cellTitle}
                    >
                      <Grid container justifyContent="space-between">
                        <Typography
                          variant="caption"
                          inline="true"
                          align="left"
                        >
                          the pricing information is kindly provided by{" "}
                          <Link
                            target="_blank"
                            style={{ color: "inherit" }}
                            variant="caption"
                            rel="nofollow"
                            href="https://www.coingecko.com/en/api_terms"
                          >
                            CoinGecko
                          </Link>
                        </Typography>
                      </Grid>
                    </Box>
                  </TableContainer>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </div>
  );
};

export default PriceInfo;
