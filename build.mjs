import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";

const deployFlag = process.argv.includes("--deploy");
const rootDir = process.cwd();
const distDir = path.join(rootDir, "dist");
const spicetifyCustomAppDir = path.join(
  process.env.APPDATA || path.join(process.env.USERPROFILE || "", "AppData", "Roaming"),
  "spicetify",
  "CustomApps",
  "playlist-studio"
);

fs.mkdirSync(distDir, { recursive: true });

// Bridge React / ReactDOM imports to Spotify's runtime Spicetify.React & Spicetify.ReactDOM
const spicetifyReactPlugin = {
  name: "spicetify-react-external",
  setup(build) {
    build.onResolve({ filter: /^react$/ }, () => ({
      path: "react",
      namespace: "spicetify-react",
    }));
    build.onResolve({ filter: /^react-dom$/ }, () => ({
      path: "react-dom",
      namespace: "spicetify-react-dom",
    }));
    build.onLoad({ filter: /.*/, namespace: "spicetify-react" }, () => ({
      contents: "module.exports = Spicetify.React;",
      loader: "js",
    }));
    build.onLoad({ filter: /.*/, namespace: "spicetify-react-dom" }, () => ({
      contents: "module.exports = Spicetify.ReactDOM;",
      loader: "js",
    }));
  },
};

const result = await esbuild.build({
  entryPoints: [path.join(rootDir, "src", "index.tsx")],
  bundle: true,
  write: false,
  format: "iife",
  globalName: "playlistDstudio",
  platform: "browser",
  target: ["chrome120"],
  jsxFactory: "Spicetify.React.createElement",
  jsxFragment: "Spicetify.React.Fragment",
  plugins: [spicetifyReactPlugin],
  minify: true,
  legalComments: "none",
});

const bundledJs = result.outputFiles[0].text;
const finalJs = `${bundledJs}\nconst render=()=>playlistDstudio.default();\n`;

fs.writeFileSync(path.join(distDir, "index.js"), finalJs, "utf8");
fs.copyFileSync(path.join(rootDir, "src", "style.css"), path.join(distDir, "style.css"));
fs.copyFileSync(path.join(rootDir, "manifest.json"), path.join(distDir, "manifest.json"));

console.log(`Built dist/index.js (${(finalJs.length / 1024).toFixed(1)} KB)`);

if (deployFlag) {
  fs.mkdirSync(spicetifyCustomAppDir, { recursive: true });
  for (const file of ["index.js", "style.css", "manifest.json"]) {
    fs.copyFileSync(path.join(distDir, file), path.join(spicetifyCustomAppDir, file));
  }
  console.log(`Deployed to ${spicetifyCustomAppDir}`);
}
