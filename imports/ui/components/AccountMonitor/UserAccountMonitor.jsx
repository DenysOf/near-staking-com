import React, { useState } from "react";
import {
  Button,
  Divider,
  Grid,
  InputAdornment,
  Link,
  makeStyles,
  Typography,
} from "@material-ui/core";
import TextField from "@material-ui/core/TextField";
import SearchIcon from "@material-ui/icons/Search";
import { useGlobalMutation, useGlobalState } from "../../../container";

const useStyles = makeStyles((theme) => ({
  divider: {
    marginBottom: 10,
    marginTop: 10,
  },
}));

const UserAccountMonitor = () => {
  const classes = useStyles();
  const stateCtx = useGlobalState();

  const MonitorInput = () => {
    const mutationCtx = useGlobalMutation();

    const [userAccountMonitor, setUserAccountMonitor] = useState({
      value: "",
      valid: true,
      message: "",
    });

    const changeHandlerMonitor = (e) => {
      e.preventDefault();
      const value = e.target.value.toLowerCase();
      setUserAccountMonitor({
        value: value,
        valid: !!value,
        message: userAccountMonitor.message,
      });
    };

    const handleAddUserMonitorClick = (e) => {
      if (
        userAccountMonitor.value &&
        ((e.type && e.type === "click") || (e.key && e.key === "Enter"))
      ) {
        if (userAccountMonitor.valid) {
          let str = userAccountMonitor.value;
          let a = str.split("/");
          mutationCtx.updateConfig({
            accountMonitor: a[0],
          });
          if (a[1]) {
            mutationCtx.updateConfig({
              poolMonitor: a[1],
            });
          }
          document.location.reload();
        }
      }
    };
    return (
      <TextField
        size={"small"}
        fullWidth
        variant="filled"
        InputProps={{
          endAdornment: (
            <InputAdornment type="button" position="end">
              <Button onClick={(e) => handleAddUserMonitorClick(e)}>
                <SearchIcon />
              </Button>
            </InputAdornment>
          ),
        }}
        name="userAccountMonitor"
        id="userAccountMonitor"
        label="Enter owner NEAR account"
        defaultValue={userAccountMonitor.value}
        onKeyDown={handleAddUserMonitorClick}
        onChange={changeHandlerMonitor}
      />
    );
  };

  return (
    <>
      <Grid item lg={12}>
        <Typography variant="body2">
          Monitor stake / rewards:
          <span>
            {stateCtx.config.accountMonitor !== "" ? (
              <Link
                color="inherit"
                variant="body2"
                target="_blank"
                style={{ textTransform: "lowercase" }}
                href={"/user/" + stateCtx.config.accountMonitor}
              >
                {stateCtx.config.accountMonitor} rewards
              </Link>
            ) : null}
          </span>
        </Typography>
        <Divider className={classes.divider} />
      </Grid>
      <Grid item lg={12}>
        <MonitorInput />
        {/*    <TextField
                    size={"small"}
                    fullWidth
                    variant="filled"
                    InputProps={{
                        endAdornment: (
                            <InputAdornment type="button" position="end">
                                <Button onClick={(e) => handleAddUserMonitorClick(e)}>
                                    <SearchIcon/>
                                </Button>
                            </InputAdornment>
                        ),
                    }}
                    name="userAccountMonitor"
                    id="userAccountMonitor"
                    label="Enter owner NEAR account"
                    defaultValue={userAccountMonitor.value}
                    onKeyDown={handleAddUserMonitorClick}
                    onChange={changeHandlerMonitor}
                />*/}
      </Grid>
    </>
  );
};

export default UserAccountMonitor;
