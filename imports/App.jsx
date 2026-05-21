import React, { Suspense, lazy, useEffect } from "react";
import { Route, Switch } from "react-router-dom";
import Index from "./ui/pages/Index";
import { BrowserRouterHook } from "./utils/use-router";
import NotFound from "./ui/pages/NotFound";
//import UserPage from "./ui/pages/UserPage";
const UserPage = lazy(() => import("./ui/pages/UserPage"));
const ValidatorPage = lazy(() => import("./ui/pages/ValidatorPage"));
const AccountBalances = lazy(() => import("./ui/pages/AccountBalances"));
import Loading from "./ui/pages/Loading";
import {
  ThemeProvider,
  createTheme,
  responsiveFontSizes,
} from "@material-ui/core/styles";
import CssBaseline from "@material-ui/core/CssBaseline";
import { useGlobalState } from "./container";
import { isMobile, isFirefox } from "react-device-detect";
import "@fontsource/work-sans/";
import RedirectFromWallet from "./ui/pages/RedirectFromWallet";
import { LicenseInfo } from "@mui/x-license-pro";

LicenseInfo.setLicenseKey(process.env.MUI_X_LICENSE_KEY || "");

function App() {
  const stateCtx = useGlobalState();

  const { palette } = createTheme();

  let theme = React.useMemo(
    () =>
      createTheme({
        breakpoints: {
          values: {
            xs: 0,
            sm: 600,
            md: 900,
            lg: 1200,
            xl: 1536,
          },
        },
        overrides: {
          MuiAlert: {
            standardWarning: {
              color: "inherit",
              backgroundColor:
                stateCtx.config.darkMode === "light" ? "#e8e8e8" : "#0d121e",
            },
          },
          MuiSvgIcon: {
            fontSizeSmall: {
              fontSize: "1rem",
            },
            colorPrimary: {
              color:
                stateCtx.config.darkMode === "light" ? "#2050E9" : "#28A6ED",
            },
          },
          MuiFormLabel: {
            root: {
              color:
                stateCtx.config.darkMode === "light" ? "#868686" : "#7284a6",
            },
          },
          MuiAppBar: {
            colorDefault: {
              backgroundColor:
                stateCtx.config.darkMode === "light" ? "#fff" : "#1C2033",
            },
          },
          MuiTableCell: {
            root: {
              borderBottom:
                stateCtx.config.darkMode === "light"
                  ? "1px solid #f5f5f5"
                  : "1px solid #0d121e",
            },
            sizeSmall: {
              paddingLeft: 24,
            },
            footer: {
              border: 0,
            },
          },
          MuiCardContent: {
            root: {
              padding: 0,
              "&:last-child": {
                paddingBottom: 0,
              },
            },
          },
          MuiFilledInput: {
            root: {
              borderRadius: 8,
              borderTopLeftRadius: 8,
              borderTopRightRadius: 8,
            },
            underline: {
              "&:before": {
                display: "none",
              },
            },
          },
          MuiOutlinedInput: {
            root: {
              position: "relative",
              "&$focused $notchedOutline": {
                borderColor:
                  stateCtx.config.darkMode === "light" ? "#002884" : "#fff",
                borderWidth: 1,
              },
            },
          },
          MuiPickersStaticWrapper: {
            root: {
              backgroundColor:
                stateCtx.config.darkMode === "light" ? "#fff" : "#151c2b",
            },
          },
          MuiSnackbarContent: {
            root: {
              backgroundColor:
                stateCtx.config.darkMode === "light" ? "#fff" : "#151c2b",
            },
          },
          MuiPaper: {
            root: {
              backgroundColor:
                stateCtx.config.darkMode === "light" ? "#fff" : "#151c2b",
            },
          },
          MuiGridPanel: {
            paper: {
              backgroundColor:
                stateCtx.config.darkMode === "light" ? "#f5f5f5" : "#202839",
            },
          },
          MuiChip: {
            root: {
              borderRadius: "2px",
            },
            colorPrimary: {
              backgroundColor: "transparent",
              "& :hover": {
                color: "#fff",
              },
            },
          },
          MuiLink: {
            root: {
              cursor: "pointer !important",
              "&:hover": {
                color: "inherit",
              },
            },
          },
          MuiDataGrid: {
            root: {
              border: 0,
              "& .MuiIconButton-root .MuiIconButton-label > svg": {
                fill:
                  stateCtx.config.darkMode === "light" ? "#2050E9" : "#28A6ED",
              },
              "& .MuiDataGrid-cell:not(.MuiDataGrid-cell--withRenderer)": {
                color:
                  stateCtx.config.darkMode === "light" ? "#646464" : "#92a4c5",
                fontSize: "0.875rem",
              },
              "& .MuiDataGrid-toolbarContainer": {
                "& .MuiButtonBase-root": {
                  textIndent: isMobile ? "-9000px" : "initial",
                  textTransform: isMobile ? "capitalize" : "none",
                  "& .MuiButton-label": {
                    "& .MuiButton-startIcon": {
                      marginRight: "8px",
                      "@media screen and (max-width: 600px)": {
                        marginRight: 0,
                      },
                    },
                  },
                  "@media screen and (max-width: 600px)": {
                    textIndent: "-9000px",
                    textTransform: "none",
                  },
                },
              },
              "& .MuiDataGrid-cell": {
                borderBottom:
                  stateCtx.config.darkMode === "light"
                    ? "1px solid #f5f5f5"
                    : "1px solid #0d121e",
              },
              "& .MuiDataGrid-summary-renderingZone": {
                display: "flex",
              },
              "& .MuiDataGrid-cell--withRenderer": {
                display: "inline-flex",
                alignItems: "center",
                flexWrap: "wrap",
              },
              "& .MuiDataGrid-columnHeaderTitleContainer": {
                whiteSpace: "normal",
              },
              "& .MuiDataGrid-columnHeaderTitle": {
                whiteSpace: "normal",
                wordWrap: "break-word",
              },
              "& .MuiDataGrid-columnHeader": {
                lineHeight: "initial",
                textAlign: "center",
              },
              "& .MuiDataGrid-columnsContainer": {
                flexDirection: "row",
                borderTop:
                  stateCtx.config.darkMode === "light"
                    ? "1px solid #f5f5f5"
                    : "1px solid #0d121e",
                borderBottom:
                  stateCtx.config.darkMode === "light"
                    ? "1px solid #f5f5f5"
                    : "1px solid #0d121e",
                "& .MuiDataGrid-columnSeparator": {
                  visibility: "hidden",
                },
              },
              "& .MuiDataGrid-row:not(.MuiDataGrid-summary-row)": {
                flexGrow: "1",
              },
            },
          },
          MuiPickersDesktopDateRangeCalendar: {
            calendar: {
              minHeight: 256,
            },
          },
          MuiPickersDay: {
            root: {
              borderRadius: 5,
              "&.Mui-selected": {
                color: "inherit",
              },
            },
          },
          MuiPickersArrowSwitcher: {
            root: {
              "& .MuiIconButton-root": {
                borderRadius: 5,
              },
              "& .MuiPickersArrowSwitcher-iconButton": {
                backgroundColor:
                  stateCtx.config.darkMode === "light" ? "#E1E1E1" : "#2D384B",
              },
            },
          },
          MuiPickersDateRangeDay: {
            root: {
              "&:first-child .MuiPickersDateRangeDay-rangeIntervalDayPreview": {
                borderTopLeftRadius: 5,
                borderBottomLeftRadius: 5,
              },
              "&:last-child .MuiPickersDateRangeDay-rangeIntervalDayPreview": {
                borderTopRightRadius: 5,
                borderBottomRightRadius: 5,
              },
            },
            rangeIntervalDayPreviewStart: {
              borderTopLeftRadius: 5,
              borderBottomLeftRadius: 5,
            },
            rangeIntervalDayHighlight: {
              "&:first-child": {
                borderTopLeftRadius: 5,
                borderBottomLeftRadius: 5,
              },
              "&:last-child": {
                borderTopRightRadius: 5,
                borderBottomRightRadius: 5,
              },
              backgroundColor:
                stateCtx.config.darkMode === "light" ? "#ACDFFC" : "#1B213A",
            },
            rangeIntervalDayHighlightStart: {
              borderTopLeftRadius: 5,
              borderBottomLeftRadius: 5,
              "& .MuiPickersDay-root.Mui-selected": {
                color: "#fff",
                borderTopLeftRadius: 5,
                borderBottomLeftRadius: 5,
                borderTopRightRadius: 0,
                borderBottomRightRadius: 0,
                backgroundColor:
                  stateCtx.config.darkMode === "light" ? "#2050E9" : "#28A6ED",
              },
            },
            rangeIntervalDayHighlightEnd: {
              borderTopRightRadius: 5,
              borderBottomRightRadius: 5,
              "& .MuiPickersDay-root.Mui-selected": {
                color: "#fff",
                borderTopLeftRadius: 0,
                borderBottomLeftRadius: 0,
                borderTopRightRadius: 5,
                borderBottomRightRadius: 5,
                backgroundColor:
                  stateCtx.config.darkMode === "light" ? "#2050E9" : "#28A6ED",
              },
            },
            dayInsideRangeInterval: {
              color:
                stateCtx.config.darkMode === "light" ? "#2050E9" : "#28A6ED",
            },
            rangeIntervalDayPreview: {
              "&.MuiPickersDateRangeDay-rangeIntervalDayPreviewStart": {
                borderTopLeftRadius: 5,
                borderBottomLeftRadius: 5,
              },
            },
          },
          MuiTablePagination: {
            root: {
              "& .MuiToolbar-root > .MuiTablePagination-input": {
                fontSize: "1rem",
              },
              "& .MuiToolbar-root > .MuiTablePagination-caption": {
                color:
                  stateCtx.config.darkMode === "light" ? "#646464" : "#92a4c5",
              },
              "& .MuiToolbar-root > .MuiTablePagination-input .MuiSelect-select":
                {
                  margin: "4px",
                  borderRadius: "4px",
                  background:
                    stateCtx.config.darkMode === "light"
                      ? "#e1e1e1"
                      : "#2d384b",
                },
            },
          },
        },
        palette: {
          type: stateCtx.config.darkMode,
          primary: {
            main: stateCtx.config.darkMode === "light" ? "#2050E9" : "#28A6ED",
            dark: "#28A6ED",
            light: "#2050E9",
            contrastText:
              stateCtx.config.darkMode === "light" ? "#2050E9" : "#28A6ED",
          },
          info: {
            main: "rgb(105, 245, 225)",
          },
          table: {
            cell: palette.augmentColor({
              main:
                stateCtx.config.darkMode === "light" ? "#424242" : "#92a4c5",
            }),
            success: palette.augmentColor({
              main: "#5ddca7",
            }),
            error: palette.augmentColor({
              main: "#ff4d4d",
            }),
          },
        },
        typography: {
          fontFamily: ['"Work Sans"', "sans-serif"].join(","),
          a: {
            "&:hover": {
              color: "hsla(0,0%,100%,.75)",
            },
          },
          button: {
            fontFamily: "'Work Sans', sans-serif",
            textTransform: "none",
            "&:hover": {
              color: "hsla(0,0%,100%,.75)",
            },
          },
        },
      }),
    [stateCtx.config.darkMode]
  );
  theme = responsiveFontSizes(theme);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouterHook>
        <Switch>
          <Route exact path="/user/:accountId">
            <Suspense fallback={<Loading />}>
              <UserPage />
            </Suspense>
          </Route>
          <Route exact path="/validator/:validatorId">
            <Suspense fallback={<Loading />}>
              <ValidatorPage />
            </Suspense>
          </Route>
          <Route exact path="/balances">
            <Suspense fallback={<Loading />}>
              <AccountBalances />
            </Suspense>
          </Route>
          <Route exact path="/redirect-from-wallet">
            <RedirectFromWallet />
          </Route>
          <Route path="/" component={Index} />
          <Route path="*">
            <NotFound />
          </Route>
        </Switch>
      </BrowserRouterHook>
    </ThemeProvider>
  );
}

export default App;
