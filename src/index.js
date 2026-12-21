import axios from 'axios';
import fs from 'fs/promises';
import path from 'path';
import * as cheerio from 'cheerio';
import debug from 'debug';
import axiosDebugLog from 'axios-debug-log';
import Listr from 'listr';

const log = debug('page-loader');
log.error = debug('page-loader:error');
axiosDebugLog.addLogger(axios, debug('axios'));

const HTML_EXT = '.html';

const normalizeName = (raw) => raw.replace(/[^a-zA-Z0-9]/g, '-');

const buildPageName = (pageUrl) => {
  const raw = `${pageUrl.host}${pageUrl.pathname.replace(/\/$/, '')}`;
  return `${normalizeName(raw)}${HTML_EXT}`;
};

const buildAssetName = (assetUrl) => {
  const ext = path.extname(assetUrl.pathname);
  const base = assetUrl.pathname.slice(0, assetUrl.pathname.length - ext.length);
  const name = normalizeName(`${assetUrl.host}${base}`);
  return ext ? `${name}${ext}` : `${name}${HTML_EXT}`;
};

const prepare = (html, pageUrl, assetsDirName) => {
  const $ = cheerio.load(html);
  const assets = [];
  const seen = new Set();
  const attrMap = [
    ['img', 'src'],
    ['script', 'src'],
    ['link', 'href'],
  ];

  attrMap.forEach(([tag, attr]) => {
    $(tag).each((_, el) => {
      const value = $(el).attr(attr);
      if (!value) return;

      const assetUrl = new URL(value, pageUrl);
      if (assetUrl.host !== pageUrl.host) return;

      const filename = buildAssetName(assetUrl);
      if (seen.has(filename)) return;
      seen.add(filename);

      assets.push({ url: assetUrl.href, filename });
      $(el).attr(attr, `${assetsDirName}/${filename}`);
    });
  });

  return { newHtml: $.html(), assets };
};

const downloadAsset = (asset, assetsDirPath) => {
  log('downloading resource: %s', asset.url);

  return axios
    .get(asset.url, { responseType: 'arraybuffer' })
    .then((response) => {
      log('resource downloaded: %s', asset.url);
      return fs.writeFile(path.join(assetsDirPath, asset.filename), response.data);
    })
    .catch((err) => {
      const message = err.isAxiosError
        ? `Cannot download resource ${asset.url}. ${err.message}`
        : `Cannot save file ${path.join(assetsDirPath, asset.filename)}. ${err.message}`;
      log.error('%s', message);
      throw new Error(message);
    });
};

const pageLoader = (url, output = process.cwd()) => {
  const pageUrl = new URL(url);
  const pageName = buildPageName(pageUrl);
  const assetsDirName = `${pageName.slice(0, -HTML_EXT.length)}_files`;
  const outputPath = path.join(output, pageName);
  const assetsDirPath = path.join(output, assetsDirName);

  log('start loading %s into %s', url, output);
  log('output file: %s', outputPath);

  return fs
    .access(output, fs.constants.W_OK)
    .catch((err) => {
      log.error('output directory is not accessible: %s (%s)', output, err.code);
      throw new Error(`Cannot write to directory ${output}. ${err.message}`);
    })
    .then(() =>
      axios
        .get(url, { responseType: 'arraybuffer' })
        .catch((err) => {
          log.error('failed to load page %s: %s', url, err.message);
          throw new Error(`Cannot load page ${url}. ${err.message}`);
        }),
    )
     .then((response) => {
      const html = response.data.toString();
      return { html, ...prepare(html, pageUrl, assetsDirName) };
    })
    .then(({ html, newHtml, assets }) => {
      log('found %d local resources: %o', assets.length, assets);

      if (assets.length === 0) {
        return fs.writeFile(outputPath, html);
      }

      return fs
        .mkdir(assetsDirPath, { recursive: true })
        .then(() => {
          const tasks = new Listr(
            assets.map((asset) => ({
              title: asset.url,
              task: () => downloadAsset(asset, assetsDirPath),
            })),
            { concurrent: true },
          );
          return tasks.run();
        })
        .then(() => fs.writeFile(outputPath, newHtml));
    })
    .then(() => {
      log('page successfully saved to %s', outputPath);
      return outputPath;
    });
};

export default pageLoader;