import React from "react";
import {
  Box,
  Chip,
  Grid,
  Icon,
  Link,
  TableCell,
  TableRow,
  Typography,
  withStyles,
} from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { useGlobalState } from "../../../container";
import { isMobile } from "react-device-detect";
import CumulativeBar from "./CumulativeBar";
import ValidatorDetails from "./ValidatorDetails/ValidatorDetails";
import { useStyles } from "../styles/validator-block-table.styles";

const StyledTableCell = withStyles((theme) => ({
  head: {
    color:
      theme.palette.type === "light"
        ? theme.palette.common.black
        : theme.palette.common.white,
    padding: theme.spacing(2),
  },
  body: {
    position: "relative",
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

const ValidatorBlockTable = (item, key, props) => {
  const { validatorsDetails } = item;

  const stateCtx = useGlobalState();
  /*  const validatorStake = (
      (+item.data.stake.toFixed(0) / +item.totalValidatorsStake.toFixed(0)) *
      100
    ).toFixed(2);*/
  const cumulativeStake = item.data.cumulative_stake.toFixed(2);

  const classes = useStyles();

  let showWarning = false;

  if (
    !stateCtx.config.passed &&
    item.sort === "stake" &&
    !item.isAsc &&
    cumulativeStake >= 35
  ) {
    stateCtx.config.passed = true;
    showWarning = true;
  }

  /*  let kicked;
    if (+item.data.validator_total_kicked_times === 0) {
      kicked = item.data.validator_total_kicked_times;
    } else if (+item.data.validator_total_kicked_times === 1) {
      kicked = (
        <span className={classes.textWarning}>
          {item.data.validator_total_kicked_times}
        </span>
      );
    } else {
      kicked = (
        <span className={classes.textError}>
          {item.data.validator_total_kicked_times}
        </span>
      );
    }*/

  // const StyledTableCell = withStyles((theme) => ({
  //   head: {
  //     color:
  //       theme.palette.type === "light"
  //         ? theme.palette.common.black
  //         : theme.palette.common.white,
  //     padding: theme.spacing(2),
  //   },
  //   body: {
  //     position: "relative",
  //     fontSize: 14,
  //   },
  // }))(TableCell);

  // const StyledTableRow = withStyles((theme) => ({
  //   root: {
  //     color:
  //       theme.palette.type === "light"
  //         ? theme.palette.common.black
  //         : theme.palette.common.white,
  //   },
  // }))(TableRow);

  /*const [extendChecked, setExtendChecked] = React.useState(false);
  
    const handleExtendChange = () => {
      setExtendChecked((prev) => !prev);
    };*/

  return item ? (
    <>
      {!isMobile && showWarning ? (
        <StyledTableRow>
          <StyledTableCell colSpan="7">
            <Alert severity="warning" icon={false}>
              <Box mr={2} display="inline">
                <Icon className={classes.textError}>
                  <img
                    type="image/svg+xml"
                    width="16"
                    height="16"
                    src="growth-arrow.svg"
                    alt=""
                  />
                </Icon>
              </Box>
              CUMULATIVE STAKE ABOVE CAN HALT THE NETWORK. IMPROVE
              DECENTRALIZATION AND DELEGATE TO VALIDATORS BELOW.
              <Box ml={2} display="inline">
                <Icon className={classes.textSuccess}>
                  <img
                    type="image/svg+xml"
                    width="16"
                    height="16"
                    src="growth-arrow.svg"
                    alt=""
                  />
                </Icon>
              </Box>
            </Alert>
          </StyledTableCell>
        </StyledTableRow>
      ) : null}
      <StyledTableRow
        className={
          stateCtx.config.poolMonitor === item.data.account_id
            ? classes.highlight
            : ""
        }
      >
        <StyledTableCell>
          <Grid display="flex" m={0} p={0}>
            <Grid spacing={3} mr={2}>
              {item.data.type.indexOf("new_validators") !== -1 ? (
                <Chip
                  size="small"
                  color="inherit"
                  label="COMING NEXT EPOCH"
                  className={classes.success}
                />
              ) : null}
              {item.data.type.indexOf("new_proposals") !== -1 ? (
                <Chip size="small" label="NEW" className={classes.success} />
              ) : null}
              {+item.data.stake <= +item.seatPriceNext ? (
                <Chip size="small" label="DECLINED" className={classes.error} />
              ) : null}{" "}
              <Box display="flex" sx={{ gap: 16 }}>
                {validatorsDetails && (
                  <ValidatorDetails validator={validatorsDetails} />
                )}
              </Box>
            </Grid>
            <Grid mr={2} mt={0}>
              {item.data.prev_epoch_kickout === "" ? (
                <>
                  {(
                    (item.data.num_produced_blocks /
                      item.data.num_expected_blocks) *
                    100
                  ).toFixed(1) <= 90 ||
                  (
                    (item.data.num_produced_chunks /
                      item.data.num_expected_chunks) *
                    100
                  ).toFixed(1) <= 90 ? (
                    <>
                      {(
                        (item.data.num_produced_blocks /
                          item.data.num_expected_blocks) *
                        100
                      ).toFixed(1) <= 80 ||
                      (
                        (item.data.num_produced_chunks /
                          item.data.num_expected_chunks) *
                        100
                      ).toFixed(1) <= 80 ? (
                        <Box display="flex" className={classes.lineError} />
                      ) : (
                        <Box display="flex" className={classes.lineWarning} />
                      )}
                    </>
                  ) : (
                    <>
                      {+item.data.stake >= +item.seatPrice ? (
                        <Box display="flex" className={classes.lineSuccess} />
                      ) : (
                        <Box display="flex" className={classes.lineWarning} />
                      )}
                    </>
                  )}
                </>
              ) : (
                <>
                  {item.data.prev_epoch_kickout === "Unstaked" ? (
                    <Box display="flex" className={classes.lineWarning} />
                  ) : (
                    <Box
                      display="flex"
                      className={
                        +item.data.num_produced_blocks === 0
                          ? classes.lineError
                          : classes.lineWarning
                      }
                    />
                  )}
                </>
              )}
              <Link
                underline="none"
                color="inherit"
                style={{ display: "inline-block" }}
                href={"validator/" + item.data.account_id}
                target="_blank"
              >
                <span className={classes.cellItem}>{item.data.account_id}</span>
              </Link>
              <Grid>
                {+item.data.stake < +item.seatPriceNext ? (
                  <Typography variant="body2" className={classes.textError}>
                    not enough stake
                  </Typography>
                ) : null}
                {item.data.prev_epoch_kickout === "" ? (
                  <>
                    {(
                      (item.data.num_produced_blocks /
                        item.data.num_expected_blocks) *
                      100
                    ).toFixed(1) <= 90 ||
                    (
                      (item.data.num_produced_chunks /
                        item.data.num_expected_chunks) *
                      100
                    ).toFixed(1) <= 90 ? (
                      <>
                        {(
                          (item.data.num_produced_blocks /
                            item.data.num_expected_blocks) *
                          100
                        ).toFixed(1) <= 80 ||
                        (
                          (item.data.num_produced_chunks /
                            item.data.num_expected_chunks) *
                          100
                        ).toFixed(1) <= 80 ? (
                          <Typography
                            variant="body2"
                            className={"text-left " + classes.textError}
                          >
                            {item.data.num_produced_blocks /
                              item.data.num_expected_blocks <
                            item.data.num_produced_chunks /
                              item.data.num_expected_chunks
                              ? (
                                  (item.data.num_produced_blocks /
                                    item.data.num_expected_blocks) *
                                  100
                                ).toFixed(1)
                              : (
                                  (item.data.num_produced_chunks /
                                    item.data.num_expected_chunks) *
                                  100
                                ).toFixed(1)}
                            % uptime
                          </Typography>
                        ) : (
                          <Typography
                            variant="body2"
                            className={"text-left " + classes.textWarning}
                          >
                            {item.data.num_produced_blocks /
                              item.data.num_expected_blocks <
                            item.data.num_produced_chunks /
                              item.data.num_expected_chunks
                              ? (
                                  (item.data.num_produced_blocks /
                                    item.data.num_expected_blocks) *
                                  100
                                ).toFixed(1)
                              : (
                                  (item.data.num_produced_chunks /
                                    item.data.num_expected_chunks) *
                                  100
                                ).toFixed(1)}
                            % uptime
                          </Typography>
                        )}
                      </>
                    ) : null}
                  </>
                ) : (
                  <>
                    {item.data.prev_epoch_kickout === "Unstaked" ? (
                      <div>paused</div>
                    ) : (
                      <div className={classes.textError}>next: kicked out</div>
                    )}
                  </>
                )}
              </Grid>
            </Grid>
            {isMobile && (
              <div>
                <div>
                  <Typography>
                    Fee:
                    {Number(+item.data.pool_fees) === +item.data.pool_fees &&
                    +item.data.pool_fees % 1 === 0
                      ? item.data.pool_fees
                      : item.data.pool_fees.toFixed(1)}
                    %
                  </Typography>
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <div id="stake" className={classes.mobileGrid}>
                      <div className={classes.mobileGridCell}>
                        <Typography>Stake:</Typography>
                      </div>
                      <div className={classes.mobileGridCell}>
                        <Typography>
                          {item.data.stake
                            .toFixed(0)
                            .toString()
                            .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                        </Typography>
                        <Typography
                          variant="body2"
                          className={classes.textGray}
                        >
                          {(
                            (item.data.stake.toFixed(0) /
                              item.totalValidatorsStake.toFixed(0)) *
                            100
                          ).toFixed(2)}
                          %
                          {+item.data.stake.toFixed(0) <=
                          +item.seatPriceNext?.toFixed(0)
                            ? ": not enough stake"
                            : ""}
                        </Typography>
                      </div>
                    </div>
                    <div id="stake-change" className={classes.mobileGrid}>
                      <div className={classes.mobileGridCell}>
                        <Typography>Stake change:</Typography>
                      </div>
                      <div className={classes.mobileGridCell}>
                        <Typography>
                          {item.data.stake.toFixed(0) -
                            item.data.prev_stake.toFixed(0) !==
                          0
                            ? Math.abs(
                                item.data.stake.toFixed(0) -
                                  item.data.prev_stake.toFixed(0)
                              )
                                .toString()
                                .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                            : null}{" "}
                          {+item.data.stake.toFixed(0) >
                          +item.data.prev_stake.toFixed(0) ? (
                            <Icon className={classes.textSuccess}>
                              <img
                                type="image/svg+xml"
                                width="16"
                                height="16"
                                src="growth-arrow.svg"
                                alt=""
                              />
                            </Icon>
                          ) : null}
                          {+item.data.stake.toFixed(0) <
                          +item.data.prev_stake.toFixed(0) ? (
                            <Icon className={classes.textError}>
                              <img
                                type="image/svg+xml"
                                width="16"
                                height="16"
                                src="growth-arrow.svg"
                                alt=""
                              />
                            </Icon>
                          ) : null}
                        </Typography>
                      </div>
                    </div>
                    <div id="deleg" className={classes.mobileGrid}>
                      <div className={classes.mobileGridCell}>
                        <Typography>Deleg:</Typography>
                      </div>
                      <div className={classes.mobileGridCell}>
                        <Typography>{item.data.delegatorsCount}</Typography>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Grid>
        </StyledTableCell>
        {!isMobile && (
          <>
            <StyledTableCell>
              <Typography>
                {Number(+item.data.pool_fees) === +item.data.pool_fees &&
                +item.data.pool_fees % 1 === 0
                  ? item.data.pool_fees
                  : item.data.pool_fees.toFixed(1)}
                %
              </Typography>
            </StyledTableCell>
            <StyledTableCell>
              <Typography>
                {item.data.stake
                  .toFixed(0)
                  .toString()
                  .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
              </Typography>
              <Typography variant="body2" className={classes.textGray}>
                {(
                  (item.data.stake.toFixed(0) /
                    item.totalValidatorsStake.toFixed(0)) *
                  100
                ).toFixed(2)}
                %
                {+item.data.stake.toFixed(0) <= +item.seatPriceNext?.toFixed(0)
                  ? ": not enough stake"
                  : ""}
              </Typography>
            </StyledTableCell>
            <StyledTableCell>
              <div>
                {item.data.stake.toFixed(0) -
                  item.data.prev_stake.toFixed(0) !==
                0
                  ? Math.abs(
                      item.data.stake.toFixed(0) -
                        item.data.prev_stake.toFixed(0)
                    )
                      .toString()
                      .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                  : null}{" "}
                {+item.data.stake.toFixed(0) >
                +item.data.prev_stake.toFixed(0) ? (
                  <Icon className={classes.textSuccess}>
                    <img
                      type="image/svg+xml"
                      width="16"
                      height="16"
                      src="growth-arrow.svg"
                      alt=""
                    />
                  </Icon>
                ) : null}
                {+item.data.stake.toFixed(0) <
                +item.data.prev_stake.toFixed(0) ? (
                  <Icon className={classes.textError}>
                    <img
                      type="image/svg+xml"
                      width="16"
                      height="16"
                      src="growth-arrow.svg"
                      alt=""
                    />
                  </Icon>
                ) : null}
              </div>
            </StyledTableCell>
            <StyledTableCell>
              <Typography>{item.data.delegatorsCount}</Typography>
            </StyledTableCell>
            <StyledTableCell style={{ position: "relative", padding: "0" }}>
              {item.sort === "stake" && cumulativeStake ? (
                <CumulativeBar
                  item={item}
                  cumulativeStake={cumulativeStake}
                  declined={
                    +item.data.stake <= +item.seatPriceNext ? "declined" : null
                  }
                  stake={(
                    (item.data.stake.toFixed(0) /
                      item.totalValidatorsStake.toFixed(0)) *
                    100
                  ).toFixed(2)}
                />
              ) : null}
            </StyledTableCell>
          </>
        )}
      </StyledTableRow>
    </>
  ) : null;
};

export default ValidatorBlockTable;
