// Mantiene los iconos SVG que comparten los botones y las pantallas.

export const paths: Record<string, string> = {
  menu: "M4 6h16M4 12h16M4 18h16",
  plus: "M12 5v14M5 12h14",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
  store: "M3 10h18M4 10v11h16V10M2 10l3-7h14l3 7M8 21v-7h8v7",
  user: "M4 21v-3a8 8 0 0 1 16 0v3M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  selfie:
    "M3 21v-4a6 6 0 0 1 9-5M12 5a4 4 0 1 1-8 0 4 4 0 0 1 8 0M13 12h10v8H13zM16 15h1M16 17h1M19 15h2M19 17h2M10 21h6",
  home: "M3 10l9-8 9 8v11h-6v-7H9v7H3z",
  offer: "M3 3h9l9 9-9 9-9-9zM7 7h.01",
  wallet: "M3 6h16v15H3zM3 6V3h13M15 11h6v6h-6z",
  truck:
    "M2 5h13v13H2zM15 10h4l3 4v4h-7M8 18a2 2 0 1 1-4 0M21 18a2 2 0 1 1-4 0",
  bell: "M4 18h16l-2-3V9a6 6 0 0 0-12 0v6zM10 21h4",
  arrow: "M5 12h14M14 7l5 5-5 5",
  back: "M19 12H5M10 7l-5 5 5 5",
  chevron: "M9 5l7 7-7 7",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  lock: "M5 10h14v12H5zM8 10V5a4 4 0 0 1 8 0v5",
  pin: "M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13zM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  file: "M5 2h9l5 5v15H5zM14 2v6h5M8 12h8M8 16h8",
  upload: "M12 16V3M7 8l5-5 5 5M3 15v6h18v-6",
  check: "M4 12l5 5L21 5",
  star: "M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z",
  close: "M5 5l14 14M19 5L5 19",
  bank: "M2 8l10-6 10 6zM4 10v9M9 10v9M15 10v9M20 10v9M2 22h20",
  shield: "M12 2l8 4v6c0 6-8 10-8 10S4 18 4 12V6zM8 12l3 3 5-6",
  message: "M3 3h18v14H8l-5 5zM7 7h10M7 11h7",
};
export const icon = (name: string) =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${paths[name] || paths.file}"></path></svg>`;
paths.search = "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0";
paths.grid = "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z";
