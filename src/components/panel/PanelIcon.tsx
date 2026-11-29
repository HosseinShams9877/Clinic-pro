const paths = {
  home: "M3 10.5 12 3l9 7.5M5 9v11h5v-6h4v6h5V9",
  calendar: "M3 6h18v15H3zM7 3v5m10-5v5M3 11h18m-13 5h2m4 0h2",
  mic: "M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8",
  wallet: "M3 5h18v14H3zM3 10h18m-14 5h4",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  document: "M5 3h10l4 4v14H5zM9 10h6m-6 4h6",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 8a8 8 0 0 1 16 0z",
  folder: "M3 6h7l2 2h9v12H3z",
  clinic: "M9 4h6v5h5v6h-5v5H9v-5H4V9h5z",
  doctor: "M5 3H3v6a6 6 0 0 0 12 0V3h-2M9 15v2a4 4 0 0 0 8 0v-3m4-2a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  scissors: "M6 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm0 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM6 8l14 12M6 16 20 4",
  coins: "M3 6c0 4 18 4 18 0S3 2 3 6v12c0 4 18 4 18 0V6m-18 6c0 4 18 4 18 0",
  flask: "M9 3h6m-5 0v7l-6 9a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3m-6 12h8",
  credit: "M4 7c0-4 16-4 16 0S4 11 4 7zm0 0v10c0 4 16 4 16 0V7M4 12c0 4 16 4 16 0",
  chat: "M5 17l-1 4 5-2c6 1 12-2 12-8 0-4-4-7-9-7s-9 3-9 7c0 2 1 4 2 6zm3-6h.1m4 0h.1m4 0h.1",
  rewards: "M3 9h18v4H3zM5 13v8h14v-8M12 9v12m0-12H8a2.5 2.5 0 1 1 2.5-2.5L12 9zm0 0h4a2.5 2.5 0 1 0-2.5-2.5L12 9z",
};

export type PanelIconName = keyof typeof paths;

export function PanelIcon({ name, stroke = 1.7 }: { name: PanelIconName; stroke?: number }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
