const glyphs: Record<string, string> = {
  Z: "M0 0H10L0 14H10", O: "M2 0H8L10 2V12L8 14H2L0 12V2Z",
  D: "M0 0H6L10 4V10L6 14H0Z", I: "M1 0H9M5 0V14M1 14H9",
  A: "M0 14L5 0L10 14M2 9H8", P: "M0 14V0H8L10 2V5L8 7H0",
  E: "M10 0H0V14H10M0 7H8", T: "M0 0H10M5 0V14",
  R: "M0 14V0H8L10 2V5L8 7H0M5 7L10 14", V: "M0 0L5 14L10 0",
  W: "M0 0L2 14L5 6L8 14L10 0",
};

export function portraitWatermark() {
  const label = "ZODIAPET PREVIEW";
  const letters = label.split("").map((letter, index) =>
    glyphs[letter] ? `<path d="${glyphs[letter]}" transform="translate(${index * 14} 0)"/>` : "",
  ).join("");
  const width = (label.length - 1) * 14 + 10;
  const line = (height: number, scale: number, opacity: number) =>
    `<g opacity="${opacity}" transform="translate(${(640 - width * scale) / 2} ${height}) scale(${scale})"><g stroke="#382617" stroke-width="3.8">${letters}</g><g stroke="#fff8e8" stroke-width="1.9">${letters}</g></g>`;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800"><g fill="none" stroke-linejoin="round" stroke-linecap="round" transform="rotate(-18 320 400)">${line(299, 1.35, .52)}${line(384, 2.1, .8)}${line(478, 1.35, .52)}</g></svg>`);
}
