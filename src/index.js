import axios from 'axios';
import * as cheerio from 'cheerio';
import fs from 'fs/promises';
import path from 'path';

const buildSlug = (url) => {
  const { hostname, pathname } = url;
  const trimmedPath = pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  return `${hostname}${trimmedPath}`.replace(/[^a-zA-Z0-9]/g, '-');
};

const buildPageName = (url) => `${buildSlug(url)}.html`;

const buildAssetName = (url) => {
  const ext = path.extname(url.pathname);
  const base = url.pathname.slice(0, url.pathname.length - ext.length);
  return `${url.hostname}${base}`.replace(/[^a-zA-Z0-9]/g, '-') + (ext || '.html');
};

const RESOURCES = [
  ['img', 'src'],
  ['link', 'href'],
  ['script', 'src'],
];

const prepare = (html, pageUrl, assetsDirName) => {
  const $ = cheerio.load(html);
  const assets = [];
  const seen = new Set();

  RESOURCES.forEach(([tag, attr]) => {
    $(tag).each((_i, el) => {
      const src = $(el).attr(attr);
      if (!src) return;

      let assetUrl;
      try {
        assetUrl = new URL(src, pageUrl);
      } catch {
        return;
      }
      if (assetUrl.origin !== pageUrl.origin) return;

      const filename = buildAssetName(assetUrl);
      if (!seen.has(assetUrl.href)) {
        seen.add(assetUrl.href);
        assets.push({ url: assetUrl.href, filename });
      }
      $(el).attr(attr, `${assetsDirName}/${filename}`);
    });
  });

  const newHtml = assets.length > 0 ? $.html() : html;
  return { newHtml, assets };
};

const downloadAsset = (asset, assetsDirPath) =>
  axios.get(asset.url, { responseType: 'arraybuffer' })
    .then((response) => fs.writeFile(path.join(assetsDirPath, asset.filename), response.data));

const pageLoader = (url, output = process.cwd()) => {
  const pageUrl = new URL(url);
  const pageName = buildPageName(pageUrl);
  const assetsDirName = `${pageName.slice(0, -'.html'.length)}_files`;
  const outputPath = path.join(output, pageName);
  const assetsDirPath = path.join(output, assetsDirName);

  return axios.get(url, { responseType: 'arraybuffer' })
    .then((response) => response.data.toString())
    .then((html) => prepare(html, pageUrl, assetsDirName))
    .then(({ newHtml, assets }) =>
      fs.mkdir(assetsDirPath, { recursive: true })
        .then(() => Promise.all(assets.map((asset) => downloadAsset(asset, assetsDirPath))))
        .then(() => fs.writeFile(outputPath, newHtml))
        .then(() => outputPath));
};

export default pageLoader;