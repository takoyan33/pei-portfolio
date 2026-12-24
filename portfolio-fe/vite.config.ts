import tailwindcss from "@tailwindcss/vite";
import { voidMarkdown } from "@void/md/plugin";
import { voidReact } from "@void/react/plugin";
import { defineConfig } from "vite";
import { voidPlugin } from "void";
import { workContentPlugin } from "./scripts/work-content-plugin.ts";
export default defineConfig({
  plugins: [
    workContentPlugin(),
    voidPlugin(),
    voidReact(),
    voidMarkdown(),
    tailwindcss(),
  ],
});
