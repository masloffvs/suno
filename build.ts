import compiler from "./compiler";
import tailwind from "bun-plugin-tailwind";

await Bun.build({
  entrypoints: ["./index.html"],
  outdir: "./dist",
  plugins: [compiler, tailwind],
  splitting: true,
  minify: true,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
});
