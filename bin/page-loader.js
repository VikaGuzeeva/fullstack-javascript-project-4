#!/usr/bin/env node
import debug from 'debug';
import { Command } from 'commander';
import pageLoader from '../src/index.js';

const log = debug('page-loader:error');

const program = new Command();

program
  .name('page-loader')
  .description('Downloads a page and saves it to the given directory')
  .version('1.0.0')
  .arguments('<url>')
  .option('-o, --output [dir]', 'output directory (default: current)', process.cwd())
  .action((url, options) =>
    pageLoader(url, options.output)
      .then((filepath) => {
        console.log(filepath);
      })
      .catch((error) => {
        const resource = error.config?.url;
        log('failed: %O', error);
        console.error(resource ? `${error.message}. Resource: ${resource}` : error.message);
        process.exitCode = 1;
      }),
  );

program.parse();