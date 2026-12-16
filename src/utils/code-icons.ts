import type { IconName } from "../components/ui/Icon/Icon.tsx";

const icons: Record<string, IconName> = {
  tsx: "atom",
  jsx: "atom",
  ts: "fileTs",
  js: "fileJs",
  mjs: "fileJs",
  css: "fileCss",
  html: "fileHtml",
  py: "filePy",
  python: "filePy",
  md: "fileMd",
  mdx: "fileMd",
  svg: "fileSvg",
  sql: "fileSql",
  rs: "fileRs",
  json: "bracketsCurly",
  txt: "fileTxt",
  text: "fileTxt",
  sh: "terminalWindow",
  bash: "terminalWindow",
  zsh: "terminalWindow",
};

export const codeIcon = (lang = "") => icons[lang.toLowerCase()] ?? "fileCode";
