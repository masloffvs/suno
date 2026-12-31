import { transformSync } from "@babel/core";
import compiler from "babel-plugin-react-compiler";
import type { BunPlugin } from "bun";

export default {
  name: "react-compiler",
  setup(build) {
    build.onLoad({ filter: /\.tsx$/ }, async ({ path }) => {
      if (path.includes("node_modules")) return;
      const result = transformSync(await Bun.file(path).text(), {
        filename: path,
        configFile: false,
        babelrc: false,
        parserOpts: { plugins: ["typescript", "jsx"] },
        plugins: [[compiler, { target: "19" }]],
      });
      if (!result?.code) throw new Error("Empty transform: " + path);
      return { contents: result.code, loader: "tsx" };
    });
  },
} satisfies BunPlugin;
