import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Drawer,
  Divider,
  InputBase,
  Container,
  useMediaQuery,
} from "@material-ui/core";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import MenuIcon from "@material-ui/icons/Menu";
import SearchIcon from "@material-ui/icons/Search";
import React, { useState, useEffect } from "react";
import { useGlobalState, useGlobalMutation } from "../../container";
import Box from "@material-ui/core/Box";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import Link from "@material-ui/core/Link";
import useRouter from "../../utils/use-router";
import Brightness4Icon from "@material-ui/icons/Brightness4";
import Brightness2Icon from "@material-ui/icons/Brightness2";
import { alpha } from "@material-ui/core/styles";

const useStyles = makeStyles((theme) => ({
  header: {
    backgroundColor: theme.palette.type === "light" ? "#fff" : "#ccc",
    paddingRight: "79px",
    paddingLeft: "118px",
    marginBottom: "200px !important",
    "@media (max-width: 900px)": {
      paddingLeft: 0,
    },
  },
  logo: {
    width: 52,
    height: 60,
    textAlign: "center",
    "& svg": {
      fill: theme.palette.type === "light" ? "#393D52" : "#fff",
    },
    "@media screen and (max-width:600px)": {
      maxWidth: 50,
      maxHeight: 50,
    },
  },
  menuButton: {
    fontFamily: "Open Sans, sans-serif",
    fontWeight: 700,
    size: "18px",
    marginLeft: "38px",
  },
  navBarItems: {
    marginLeft: theme.spacing(1),
  },
  navBarText: {
    marginTop: theme.spacing(3),
  },
  toolbar: {
    display: "flex",
    minHeight: 96,
    [theme.breakpoints.down("md")]: {
      minHeight: 74,
    },
    justifyContent: "space-between",
  },
  logoBox: {
    maxWidth: 256,
    display: "flex",
    flexWrap: "nowrap",
    alignItems: "center",
    width: "100%",
    whiteSpace: "nowrap",
    fontWeight: "bold",
    fontSize: 10,
  },
  logoTitle: { fontSize: 24, fontWeight: 700, lineHeight: 1 },
  logoSubtitle: { fontSize: 14, fontWeight: 700 },
  drawerContainer: {
    padding: "20px 30px",
  },
  title: {
    flexGrow: 1,
  },
  search: {
    position: "relative",
    borderRadius: theme.shape.borderRadius,
    backgroundColor: alpha(
      theme.palette.type === "light"
        ? theme.palette.common.black
        : theme.palette.common.white,
      0.15
    ),
    "&:hover": {
      backgroundColor: alpha(
        theme.palette.type === "light"
          ? theme.palette.common.black
          : theme.palette.common.white,
        0.25
      ),
    },
    marginRight: theme.spacing(2),
    marginLeft: 0,
    width: "100%",
    [theme.breakpoints.up("sm")]: {
      marginLeft: theme.spacing(3),
      width: "auto",
    },
  },
  searchIcon: {
    padding: theme.spacing(0, 2),
    height: "100%",
    position: "absolute",
    pointerEvents: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  inputRoot: {
    color: "inherit",
    width: "100%",
  },
  inputInput: {
    padding: theme.spacing(1, 1, 1, 0),
    paddingLeft: `calc(1em + ${theme.spacing(4)}px)`,
    transition: theme.transitions.create("width"),
    width: "100%",
    [theme.breakpoints.up("md")]: {
      width: "40ch",
    },
  },
  navRightBlock: {
    display: "flex",
    width: "100%",
    justifyContent: "flex-end",
    "& .MuiSwitch-track": {
      backgroundColor:
        theme.palette.type === "light"
          ? theme.palette.primary.light
          : theme.palette.primary.dark,
    },
    "& .MuiSwitch-switchBase": {
      color:
        theme.palette.type === "light"
          ? theme.palette.primary.light
          : theme.palette.primary.dark,
    },
  },
  navLink: {
    fontSize: "1rem",
  },
}));

export default function Navbar() {
  const classes = useStyles();
  const router = useRouter();
  const stateCtx = useGlobalState();
  const mutationCtx = useGlobalMutation();

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [state, setState] = useState({
    drawerOpen: false,
    darkMode: stateCtx.config.darkMode === "dark",
  });

  const handleDarkModeToggle = () => {
    setState({ ...state, darkMode: !state.darkMode });
  };

  /*  const handleSearchClick = (e) => {
    if (e.key === 'Enter' && search !== '') {
      e.preventDefault();
      const path = router.location.pathname;
      //const newWindow = window.open("/user/" + search, (path.indexOf('/user/') === -1) ? '_blank' : '_self', 'noopener,noreferrer')
      const newWindow = window.location.assign("/user/" + search);
      if (newWindow) newWindow.opener = null;
    }
  };*/

  /*

  const handleSearchChange = (e) => {
    e.preventDefault();
    setSearch(e.target.value);
  };
*/

  useEffect(() => {
    if (state.darkMode !== (stateCtx.config.darkMode === "dark"))
      mutationCtx.updateConfig({
        darkMode: state.darkMode ? "dark" : "light",
      });
  }, [state.darkMode]);

  const { drawerOpen } = state;

  /*  useEffect(() => {
    const setResponsiveness = () => {
      return window.innerWidth < 900
        ? setState((prevState) => ({ ...prevState, mobileView: true }))
        : setState((prevState) => ({ ...prevState, mobileView: false }));
    };

    setResponsiveness();

    window.addEventListener("resize", () => setResponsiveness());
  }, []);*/

  const SearchBox = () => {
    const [search, setSearch] = useState(null);

    const handleSearchClick = (e) => {
      if (e.key === "Enter" && search !== "") {
        e.preventDefault();
        const path = router.location.pathname;
        const newWindow = window.open(
          "/user/" + search,
          path.indexOf("/user/") === -1 ? "_blank" : "_self",
          "noopener,noreferrer"
        );
        //const newWindow = window.location.assign("/user/" + search);
        if (newWindow) newWindow.opener = null;
      }
    };

    const handleSearchChange = (e) => {
      e.preventDefault();
      setSearch(e.target.value);
    };

    return (
      <div className={classes.search}>
        <div className={classes.searchIcon}>
          <SearchIcon />
        </div>
        <InputBase
          onKeyDown={handleSearchClick}
          onChange={handleSearchChange}
          defaultValue={search ? search : ""}
          placeholder="Search for account rewards"
          classes={{
            root: classes.inputRoot,
            input: classes.inputInput,
          }}
          inputProps={{ "aria-label": "search" }}
        />
      </div>
    );
  };

  const displayDesktop = () => {
    return (
      <Container maxWidth="lg">
        <Toolbar className={classes.toolbar}>
          <Box className={classes.logoBox}>
            <a href="/">
              <LogoIcon />
            </a>
            <Box
              display="flex"
              flexDirection="column"
              sx={{ mx: 2 }}
            >
              <Typography component="span" className={classes.logoTitle} style={{ textTransform: "uppercase" }}>
                NEAR-STAKING
              </Typography>
              <Typography component="span" className={classes.logoSubtitle} style={{ textTransform: "none" }}>
                by{" "}
                <a
                  style={{ color: "inherit" }}
                  href="https://starduststaking.com/"
                  target="_blank"
                >
                  Stardust Staking
                </a>
              </Typography>
            </Box>
          </Box>
          <SearchBox />
          <Box dispaly="flex" className={classes.navRightBlock}>
            <Box
              component="nav"
              style={{
                display: "flex",
                flexDirection: "row",
                padding: 0,
                marginRight: "16px",
              }}
              color="textPrimary"
            >
              <Link
                className={classes.navLink}
                component={Button}
                underline="none"
                color="textPrimary"
                href="/"
              >
                Home
              </Link>
              <Link
                className={classes.navLink}
                component={Button}
                underline="none"
                color="textSecondary"
                href="/stats"
              >
                Validator Stats
              </Link>
              <Link
                className={classes.navLink}
                component={Button}
                underline="none"
                color="textSecondary"
                href="/balances"
              >
                Balances
              </Link>
            </Box>
            {DarkSwitchBtn}
          </Box>
          {getMenuButtons(false)}
        </Toolbar>
      </Container>
    );
  };

  const displayMobile = () => {
    const handleDrawerOpen = () =>
      setState((prevState) => ({ ...prevState, drawerOpen: true }));
    const handleDrawerClose = () =>
      setState((prevState) => ({ ...prevState, drawerOpen: false }));

    return (
      <Toolbar>
        <LogoIcon />
        <div>{!isMobile && { nearLogo }}</div>
        <Box flexGrow={1} textAlign="right">
          <IconButton
            {...{
              edge: "start",
              color: "default",
              "aria-label": "menu",
              "aria-haspopup": "true",
              onClick: handleDrawerOpen,
            }}
          >
            <MenuIcon />
          </IconButton>
          <Drawer
            {...{
              anchor: "left",
              open: drawerOpen,
              onClose: handleDrawerClose,
            }}
          >
            <div className={classes.drawerContainer}>
              {nearLogo}
              <Divider />
              {DarkSwitchBtn}
              <Divider />
              {getMenuButtons(true)}
              <SearchBox />
            </div>
          </Drawer>
        </Box>
      </Toolbar>
    );
  };

  const DarkSwitchBtn = (
    <IconButton
      {...{
        edge: "start",
        color: "default",
        "aria-label": "menu",
        "aria-haspopup": "true",
        onClick: handleDarkModeToggle,
      }}
    >
      {state.darkMode ? <Brightness4Icon /> : <Brightness2Icon />}
    </IconButton>
  );

  function LogoIcon() {
    return (
      <span className={classes.logo}>
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 52 60"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M29.4614 3.47762C30.4318 3.47762 31.2184 2.69913 31.2184 1.73881C31.2184 0.778491 30.4318 0 29.4614 0C28.491 0 27.7044 0.778491 27.7044 1.73881C27.7044 2.69913 28.491 3.47762 29.4614 3.47762ZM23.7071 11.9248C25.4053 11.9248 26.7819 10.5625 26.7819 8.88192C26.7819 7.20136 25.4053 5.839 23.7071 5.839C22.0089 5.839 20.6322 7.20136 20.6322 8.88192C20.6322 10.5625 22.0089 11.9248 23.7071 11.9248ZM13.7202 11.9249C15.4184 11.9249 16.795 10.5625 16.795 8.88193C16.795 7.20137 15.4184 5.83901 13.7202 5.83901C12.022 5.83901 10.6454 7.20137 10.6454 8.88193C10.6454 10.5625 12.022 11.9249 13.7202 11.9249ZM36.7684 8.88192C36.7684 10.5625 35.3918 11.9248 33.6936 11.9248C31.9954 11.9248 30.6187 10.5625 30.6187 8.88192C30.6187 7.20136 31.9954 5.839 33.6936 5.839C35.3918 5.839 36.7684 7.20136 36.7684 8.88192ZM42.8017 11.0554C44.0147 11.0554 44.9981 10.0823 44.9981 8.88191C44.9981 7.68151 44.0147 6.7084 42.8017 6.7084C41.5887 6.7084 40.6054 7.68151 40.6054 8.88191C40.6054 10.0823 41.5887 11.0554 42.8017 11.0554ZM51.9101 8.88193C51.9101 9.72221 51.2218 10.4034 50.3727 10.4034C49.5236 10.4034 48.8352 9.72221 48.8352 8.88193C48.8352 8.04165 49.5236 7.36047 50.3727 7.36047C51.2218 7.36047 51.9101 8.04165 51.9101 8.88193ZM38.1899 54.161C36.4917 54.161 35.1151 52.7986 35.1151 51.118C35.1151 49.4375 36.4917 48.0751 38.1899 48.0751C39.8881 48.0751 41.2648 49.4375 41.2648 51.118C41.2648 52.7986 39.8881 54.161 38.1899 54.161ZM25.1282 51.118C25.1282 52.7986 26.5049 54.161 28.203 54.161C29.9012 54.161 31.2779 52.7986 31.2779 51.118C31.2779 49.4375 29.9012 48.0751 28.203 48.0751C26.5049 48.0751 25.1282 49.4375 25.1282 51.118ZM18.2165 54.161C16.5183 54.161 15.1417 52.7986 15.1417 51.118C15.1417 49.4375 16.5183 48.0751 18.2165 48.0751C19.9147 48.0751 21.2914 49.4375 21.2914 51.118C21.2914 52.7986 19.9147 54.161 18.2165 54.161ZM6.91204 51.118C6.91204 52.3184 7.89536 53.2915 9.10835 53.2915C10.3213 53.2915 11.3047 52.3184 11.3047 51.118C11.3047 49.9176 10.3213 48.9445 9.10835 48.9445C7.89536 48.9445 6.91204 49.9176 6.91204 51.118ZM1.53744 52.6395C0.688337 52.6395 0 51.9583 0 51.118C0 50.2778 0.688337 49.5966 1.53744 49.5966C2.38655 49.5966 3.07489 50.2778 3.07489 51.118C3.07489 51.9583 2.38655 52.6395 1.53744 52.6395ZM30.1216 25.7764C30.1216 27.4569 31.4982 28.8193 33.1964 28.8193C34.8946 28.8193 36.2713 27.4569 36.2713 25.7764C36.2713 24.0958 34.8946 22.7334 33.1964 22.7334C31.4982 22.7334 30.1216 24.0958 30.1216 25.7764ZM23.2101 28.8193C21.5119 28.8193 20.1352 27.4569 20.1352 25.7764C20.1352 24.0958 21.5119 22.7334 23.2101 22.7334C24.9083 22.7334 26.2849 24.0958 26.2849 25.7764C26.2849 27.4569 24.9083 28.8193 23.2101 28.8193ZM11.9056 25.7764C11.9056 26.9768 12.889 27.9499 14.1019 27.9499C15.3149 27.9499 16.2982 26.9768 16.2982 25.7764C16.2982 24.576 15.3149 23.6029 14.1019 23.6029C12.889 23.6029 11.9056 24.576 11.9056 25.7764ZM6.53098 27.2978C5.68187 27.2978 4.99354 26.6167 4.99354 25.7764C4.99354 24.9361 5.68187 24.2549 6.53098 24.2549C7.38009 24.2549 8.06842 24.9361 8.06842 25.7764C8.06842 26.6167 7.38009 27.2978 6.53098 27.2978ZM22.3986 34.2236C22.3986 35.9042 21.0219 37.2665 19.3237 37.2665C17.6255 37.2665 16.2489 35.9042 16.2489 34.2236C16.2489 32.543 17.6255 31.1807 19.3237 31.1807C21.0219 31.1807 22.3986 32.543 22.3986 34.2236ZM29.3105 37.2665C31.0087 37.2665 32.3854 35.9042 32.3854 34.2236C32.3854 32.543 31.0087 31.1807 29.3105 31.1807C27.6123 31.1807 26.2356 32.543 26.2356 34.2236C26.2356 35.9042 27.6123 37.2665 29.3105 37.2665ZM40.6149 34.2236C40.6149 35.424 39.6315 36.3971 38.4185 36.3971C37.2055 36.3971 36.2222 35.424 36.2222 34.2236C36.2222 33.0232 37.2055 32.0501 38.4185 32.0501C39.6315 32.0501 40.6149 33.0232 40.6149 34.2236ZM45.9894 35.7451C46.8384 35.7451 47.5268 35.0639 47.5268 34.2236C47.5268 33.3833 46.8384 32.7022 45.9894 32.7022C45.1403 32.7022 44.452 33.3833 44.452 34.2236C44.452 35.0639 45.1403 35.7451 45.9894 35.7451ZM16.2488 17.3292C16.2488 19.0097 17.6255 20.3721 19.3236 20.3721C21.0218 20.3721 22.3985 19.0097 22.3985 17.3292C22.3985 15.6486 21.0218 14.2862 19.3236 14.2862C17.6255 14.2862 16.2488 15.6486 16.2488 17.3292ZM10.2156 19.5027C9.00259 19.5027 8.01927 18.5295 8.01927 17.3291C8.01927 16.1287 9.00259 15.1556 10.2156 15.1556C11.4286 15.1556 12.4119 16.1287 12.4119 17.3291C12.4119 18.5295 11.4286 19.5027 10.2156 19.5027ZM1.1073 17.3292C1.1073 18.1694 1.79563 18.8506 2.64473 18.8506C3.49383 18.8506 4.18216 18.1694 4.18216 17.3292C4.18216 16.4889 3.49383 15.8077 2.64473 15.8077C1.79563 15.8077 1.1073 16.4889 1.1073 17.3292ZM24.8054 58.2612C24.8054 59.2215 24.0187 60 23.0483 60C22.0779 60 21.2913 59.2215 21.2913 58.2612C21.2913 57.3009 22.0779 56.5224 23.0483 56.5224C24.0187 56.5224 24.8054 57.3009 24.8054 58.2612ZM33.0349 45.7137C34.7331 45.7137 36.1097 44.3514 36.1097 42.6708C36.1097 40.9903 34.7331 39.6279 33.0349 39.6279C31.3367 39.6279 29.9601 40.9903 29.9601 42.6708C29.9601 44.3514 31.3367 45.7137 33.0349 45.7137ZM44.3394 42.6708C44.3394 43.8712 43.356 44.8443 42.143 44.8443C40.93 44.8443 39.9467 43.8712 39.9467 42.6708C39.9467 41.4704 40.93 40.4973 42.143 40.4973C43.356 40.4973 44.3394 41.4704 44.3394 42.6708ZM49.7139 44.1923C50.563 44.1923 51.2513 43.5111 51.2513 42.6708C51.2513 41.8305 50.563 41.1494 49.7139 41.1494C48.8648 41.1494 48.1764 41.8305 48.1764 42.6708C48.1764 43.5111 48.8648 44.1923 49.7139 44.1923Z"
            fill="url(#paint0_linear_108_123)"
          />
          <defs>
            <linearGradient
              id="paint0_linear_108_123"
              x1="12.73"
              y1="10.4572"
              x2="41.516"
              y2="60.2617"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#7B61FF" />
              <stop offset="0.5" stopColor="#BD1D64" />
              <stop offset="1" stopColor="#FF891D" />
            </linearGradient>
          </defs>
        </svg>
      </span>
    );
  }

  const nearLogo = (
    <div>
      <Typography
        variant="h6"
        component="h1"
        className={classes.title}
        noWrap
        style={{ marginRight: 7 }}
      >
        NEAR-STAKING
      </Typography>
    </div>
  );

  const getMenuButtons = () => {
    return isMobile ? (
      <List color="text.primary">
        <ListItem>
          <Link
            component={Button}
            underline="none"
            color="textSecondary"
            href="/"
          >
            Home
          </Link>
        </ListItem>
        <ListItem>
          <Link
            component={Button}
            underline="none"
            color="textSecondary"
            href="/stats"
          >
            Validator Stats
          </Link>
        </ListItem>
        <ListItem>
          <Link
            component={Button}
            underline="none"
            color="textSecondary"
            href="/balances"
          >
            Balances
          </Link>
        </ListItem>
      </List>
    ) : null;
  };
  return (
    <AppBar color="default" position="static" elevation={0} className="mb-3">
      {isMobile ? displayMobile() : displayDesktop()}
    </AppBar>
  );
}
