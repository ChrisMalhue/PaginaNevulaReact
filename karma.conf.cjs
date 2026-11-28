const webpack = require('webpack');

module.exports = function (config) {
  config.set({
    frameworks: ['jasmine', 'webpack'],
    files: [
      'src/test/setupTests.js',
      'src/test/**/*.spec.jsx',
    ],
    preprocessors: {
      'src/test/setupTests.js': ['webpack'],
      'src/test/**/*.spec.jsx': ['webpack'],
    },
    webpack: {
      mode: 'development',
      devtool: 'inline-source-map',
      plugins: [
        new webpack.DefinePlugin({
          __API_URL__: JSON.stringify('http://localhost:8080'),
          __SITE_URL__: JSON.stringify(''),
          __IMGBB_API_KEY__: JSON.stringify('test-imgbb-key'),
        }),
      ],
      module: {
        rules: [
          {
            test: /\.jsx?$/,
            exclude: /node_modules/,
            use: {
              loader: 'babel-loader',
              options: {
                presets: [
                  '@babel/preset-env',
                  ['@babel/preset-react', { runtime: 'automatic' }],
                ],
              },
            },
          },
          { test: /\.m?js$/, resolve: { fullySpecified: false } },
          { test: /\.css$/, use: ['style-loader', 'css-loader'] },
          { test: /\.(webp|webm|png|jpe?g|svg|gif)$/i, type: 'asset/resource' },
        ],
      },
      resolve: { extensions: ['.js', '.jsx'] },
    },
    reporters: ['progress', 'kjhtml', 'coverage'],
    coverageReporter: { type: 'html', dir: 'coverage/' },
    browsers: ['ChromeHeadless'],
    singleRun: true,
    logLevel: config.LOG_ERROR,
    restartOnFileChange: true,
    plugins: [
      'karma-jasmine',
      'karma-webpack',
      'karma-chrome-launcher',
      'karma-coverage',
      'karma-jasmine-html-reporter',
    ],
  });
};