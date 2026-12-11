// Build-time render: the same App that runs in the browser is rendered to HTML here, so the
// generated page already holds the shop and React hydrates it instead of replacing it.
import * as _ from "react";
import * as u from "react/jsx-runtime";
import { renderToString } from "react-dom/server";
import { App } from "./main.js";

export function render() {
  return renderToString(u.jsx(u.Fragment, { children: u.jsx(App, {}) }));
}
