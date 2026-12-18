import axios from 'axios';
import fs from 'fs/promises';
import path from 'path';
import * as cheerio from 'cheerio';
import debug from 'debug';
import 'axios-debug-log';
import Listr from 'listr';

const log = debug('page-loader');
log.error = debug('page-loader:error');

const normalizeName = (raw) => raw
  .replace(/[^a-zA-Z0-9]/g, '-')
  .replace(/-{2,}/g, '-')
  .replace(/^-|-$/g, '');

const buildPageName = (pageUrl) => {
  const raw = `${pageUrl.host}${pageUrl.pathname.replace(/\/$/, '')}`;
  return `${normalizeName(raw)}.html`;
};

const buildAssetName = (assetUrl) => {
  const ext = path.extname(assetUrl.pathname);
  const base = assetUrl.pathname.slice(0, assetUrl.pathname.length - ext.length);
  const name = normalizeName(`${assetUrl.host}${base}`);
  return ext ? `${name}${ext}` : `${name}.html`;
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
      if (assetUrl.href === pageUrl.href) {
        $(el).attr(attr, `${assetsDirName}/${buildPageName(pageUrl)}`);
        return;
      }

      const filename = buildAssetName(assetUrl);
      if (seen.has(filename)) return;
      seen.add(filename);

      assets.push({ url: assetUrl.href, filename });
      $(el).attr(attr, `${assetsDirName}/${filename}`);
    });
  });

  return { newHtml: $.html(), assets };
};

const downloadAsset = async (asset, assetsDirPath) => {
  log('downloading resource: %s', asset.url);

  let data;
  try {
    const response = await axios.get(asset.url, { responseType: 'arraybuffer' });
    data = response.data;
    log('resource downloaded: %s -> %s', asset.url, asset.filename);
  } catch (err) {
    log.error('failed to download resource %s: %s', asset.url, err.message);
    throw new Error(`Cannot download resource ${asset.url}. ${err.message}`);
  }

  try {
    await fs.writeFile(path.join(assetsDirPath, asset.filename), data);
  } catch (err) {
    log.error('failed to save resource %s: %s', asset.filename, err.message);
    throw new Error(`Cannot save file ${path.join(assetsDirPath, asset.filename)}. ${err.message}`);
  }
};

const pageLoader = async (url, output = process.cwd()) => {
  const pageUrl = new URL(url);
  const pageName = buildPageName(pageUrl);
  const assetsDirName = `${pageName.slice(0, -'.html'.length)}_files`;
  const outputPath = path.join(output, pageName);
  const assetsDirPath = path.join(output, assetsDirName);

  log('start loading %s into %s', url, output);
  log('output file: %s', outputPath);

  try {
    await fs.access(output, fs.constants.W_OK);
    log('output directory is accessible: %s', output);
  } catch (err) {
    log.error('output directory is not accessible: %s', output);
    throw new Error(`Cannot write to directory ${output}. ${err.message}`);
  }

  let response;
  try {
    response = await axios.get(url, { responseType: 'arraybuffer' });
    log('page loaded, status %s', response.status);
  } catch (err) {
    log.error('failed to load page %s: %s', url, err.message);
    throw new Error(`Cannot load page ${url}. ${err.message}`);
  }

  const html = response.data.toString();
  const { newHtml, assets } = prepare(html, pageUrl, assetsDirName);
  log('found %d local resources: %o', assets.length, assets);

  if (assets.length === 0) {
    await fs.writeFile(outputPath, html);
    log('page successfully saved to %s', outputPath);
    return outputPath;
  }

  await fs.mkdir(assetsDirPath, { recursive: true });

  const errors = [];

  const tasks = new Listr(
    assets.map((asset) => ({
      title: asset.url,
      task: async () => {
        try {
          await downloadAsset(asset, assetsDirPath);
        } catch (err) {
          errors.push(err);
          throw err;
        }
      },
    })),
    { concurrent: true, exitOnError: false },
  );

  try {
    await tasks.run();
  } catch (err) {
    log.error('resources loading failed: %O', err);
  }

  if (errors.length > 0) {
    const details = errors.map((err) => err.message).join('\n');
    throw new Error(`Failed to download resources:\n${details}`);
  }

  try {
    await fs.writeFile(outputPath, newHtml);
  } catch (err) {
    log.error('failed to save page: %s', err.message);
    throw new Error(`Cannot save page to file ${outputPath}. ${err.message}`);
  }

  log('page successfully saved to %s', outputPath);
  return outputPath;
};

export default pageLoader;