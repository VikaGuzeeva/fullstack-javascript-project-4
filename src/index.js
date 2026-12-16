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
  return `${url.hostname}${base}`.replace(/[^a-zA-Z0-9]/g, '-') + ext;
};

const prepare = (html, pageUrl, assetsDirName) => {
  const $ = cheerio.load(html);
  const assets = [];

  $('img').each((_i, el) => {
    const src = $(el).attr('src');
    if (!src) return;
    const assetUrl = new URL(src, pageUrl);
    if (assetUrl.origin !== pageUrl.origin) return;
    const filename = buildAssetName(assetUrl);
    assets.push({ url: assetUrl.href, filename });
    $(el).attr('src', `${assetsDirName}/${filename}`);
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
    .then(() => Promise.all(assets.map(asset => downloadAsset(asset, assetsDirPath))))
    .then(() => fs.writeFile(outputPath, newHtml))
    .then(() => outputPath)
)
};

export default pageLoader;