// One place to get React from.
//
// React, ReactDOM and htm are loaded as browser globals in index.html.
// Every other file imports from here, so swapping to a bundler later
// only means changing this file.

const { React, ReactDOM, htm } = window;

export const {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  Fragment,
} = React;

export const createRoot = ReactDOM.createRoot;

// `html` is our JSX: html`<div className="x">${value}</div>`
export const html = htm.bind(React.createElement);
