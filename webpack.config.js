const path = require("path");
const CopyPlugin = require("copy-webpack-plugin");
const MiniCssExtractPlugin = require("mini-css-extract-plugin");

module.exports = (env, argv) => {
  const isProd = argv.mode === "production";

  return {
    entry: {
      background: "./src/background/service_worker.ts",
      content: "./src/content/inject.ts",
      popup: "./src/popup/index.tsx",
    },
    output: {
      path: path.resolve(__dirname, "dist"),
      filename: "[name].js",
      clean: true,
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          use: "ts-loader",
          exclude: /node_modules/,
        },
        {
          test: /\.css$/,
          use: [MiniCssExtractPlugin.loader, "css-loader", "postcss-loader"],
        },
      ],
    },
    resolve: {
      extensions: [".ts", ".tsx", ".js"],
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
    },
    plugins: [
      new CopyPlugin({
        patterns: [
          { from: "public", to: "." },
          { from: "src/_locales", to: "_locales" },
        ],
      }),
      new MiniCssExtractPlugin({ filename: "[name].css" }),
    ],
    devtool: isProd ? false : "cheap-module-source-map",
    optimization: {
      minimize: isProd,
    },
  };
};
