import { test, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import nock from 'nock';
import os from 'os';
import path from 'path';
import fsp from 'fs/promises';
import { fileURLToPath } from 'url';
import * as cheerio from 'cheerio';

import pageLoader from '../src/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const getFixturePath = (name) => path.join(__dirname, '__fixtures__', name);
const readFixture = (name) => fsp.readFile(getFixturePath(name), 'utf-8');

let outputDir;

beforeAll(() => {
  nock.disableNetConnect();
});

afterAll(() => {
  nock.enableNetConnect();
});

beforeEach(async () => {
  nock.cleanAll();
  outputDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'page-loader-'));
});

test('downloads a page and saves it with the correct name', async () => {
  const url = 'https://ru.hexlet.io/courses';
  const fixture = await readFixture('courses.html');
  nock('https://ru.hexlet.io').get('/courses').reply(200, fixture);

  const result = await pageLoader(url, outputDir);

  const expectedFilepath = path.join(outputDir, 'ru-hexlet-io-courses.html');
  expect(result).toBe(expectedFilepath);

  const actual = await fsp.readFile(result, 'utf-8');
  expect(actual).toBe(fixture);
});

test('builds filename without protocol and dots', async () => {
  const url = 'https://hexlet.io';
  const fixture = await readFixture('courses.html');
  nock('https://hexlet.io').get('/').reply(200, fixture);

  const result = await pageLoader(url, outputDir);

  const expectedFilepath = path.join(outputDir, 'hexlet-io.html');
  expect(result).toBe(expectedFilepath);
});

test('fails on network errors', async () => {
  nock('https://ru.hexlet.io').get('/courses').replyWithError('network error');

  await expect(
    pageLoader('https://ru.hexlet.io/courses', outputDir),
  ).rejects.toThrow(/network error/);
});

test('fails on http errors', async () => {
  nock('https://ru.hexlet.io').get('/courses').reply(404);

  await expect(
    pageLoader('https://ru.hexlet.io/courses', outputDir),
  ).rejects.toThrow(/404/);
});

test('downloads all local resources and rewrites html', async () => {
  const url = 'https://ru.hexlet.io/courses';
  const htmlFixture = await readFixture('courses-with-images.html');
  const expected = await readFixture('courses-with-images-expected.html');
  const image = await fsp.readFile(getFixturePath('nodejs.png'));

  nock('https://ru.hexlet.io')
    .get('/courses').twice()
    .reply(200, htmlFixture);
  nock('https://ru.hexlet.io')
    .get('/assets/professions/nodejs.png')
    .reply(200, image);
  nock('https://ru.hexlet.io')
    .get('/assets/application.css')
    .reply(200, 'body { color: red; }');
  nock('https://ru.hexlet.io')
    .get('/packs/js/runtime.js')
    .reply(200, 'console.log(1);');

  const result = await pageLoader(url, outputDir);

  expect(result).toBe(path.join(outputDir, 'ru-hexlet-io-courses.html'));

  const actualHtml = await fsp.readFile(
    path.join(outputDir, 'ru-hexlet-io-courses.html'),
    'utf-8',
  );
  const normalize = (html) => cheerio.load(html).html().trim();
  expect(normalize(actualHtml)).toBe(normalize(expected));

  const actualImage = await fsp.readFile(
    path.join(outputDir, 'ru-hexlet-io-courses_files', 'ru-hexlet-io-assets-professions-nodejs.png'),
  );
  expect(actualImage.equals(image)).toBe(true);
});

test('downloads css and script files with correct names', async () => {
  const url = 'https://ru.hexlet.io/courses';
  const htmlFixture = await readFixture('courses-with-images.html');

  nock('https://ru.hexlet.io')
    .get('/courses').twice()
    .reply(200, htmlFixture);
  nock('https://ru.hexlet.io')
    .get('/assets/professions/nodejs.png')
    .reply(200, Buffer.from('fake png'));
  nock('https://ru.hexlet.io')
    .get('/assets/application.css')
    .reply(200, 'body { color: red; }');
  nock('https://ru.hexlet.io')
    .get('/packs/js/runtime.js')
    .reply(200, 'console.log(1);');

  await pageLoader(url, outputDir);

  const files = await fsp.readdir(
    path.join(outputDir, 'ru-hexlet-io-courses_files'),
  );
  expect(files.sort()).toEqual([
    'ru-hexlet-io-assets-application.css',
    'ru-hexlet-io-assets-professions-nodejs.png',
    'ru-hexlet-io-courses.html',
    'ru-hexlet-io-packs-js-runtime.js',
  ]);
});

test('fails when a resource returns http error', async () => {
  const htmlFixture = await readFixture('courses-with-images.html');

  nock('https://ru.hexlet.io').get('/courses').reply(200, htmlFixture);
  nock('https://ru.hexlet.io')
    .get('/assets/professions/nodejs.png')
    .reply(404);

  await expect(
    pageLoader('https://ru.hexlet.io/courses', outputDir),
  ).rejects.toThrow(/nodejs\.png/);
});

test('fails when a resource fails on network error', async () => {
  const htmlFixture = await readFixture('courses-with-images.html');

  nock('https://ru.hexlet.io').get('/courses').reply(200, htmlFixture);
  nock('https://ru.hexlet.io')
    .get('/assets/professions/nodejs.png')
    .replyWithError('connection refused');

  await expect(
    pageLoader('https://ru.hexlet.io/courses', outputDir),
  ).rejects.toThrow(/nodejs\.png/);
});

test('fails when output directory does not exist', async () => {
  nock('https://ru.hexlet.io').get('/courses').reply(200, '<html></html>');

  const missingDir = path.join(outputDir, 'no-such-dir');

  await expect(
    pageLoader('https://ru.hexlet.io/courses', missingDir),
  ).rejects.toThrow(/no-such-dir/);
});

test('fails when output directory is not writable', async () => {
  nock('https://ru.hexlet.io').get('/courses').reply(200, '<html></html>');

  await fsp.mkdir(path.join(outputDir, 'readonly'), { recursive: true });
  await fsp.chmod(path.join(outputDir, 'readonly'), 0o555);

  await expect(
    pageLoader('https://ru.hexlet.io/courses', path.join(outputDir, 'readonly')),
  ).rejects.toThrow(/EACCES|permission/i);

  await fsp.chmod(path.join(outputDir, 'readonly'), 0o755);
});

test('fails when a resource cannot be downloaded', async () => {
  const url = 'https://ru.hexlet.io/courses';
  const htmlFixture = await readFixture('courses-with-images.html');

  nock('https://ru.hexlet.io').get('/courses').reply(200, htmlFixture);
  nock('https://ru.hexlet.io')
    .get('/assets/professions/nodejs.png')
    .reply(404);

  await expect(pageLoader(url, outputDir))
    .rejects.toThrow(/404/);
});

test('fails when output directory does not exist', async () => {
  const url = 'https://ru.hexlet.io/courses';
  nock('https://ru.hexlet.io').get('/courses').reply(200, '<html></html>');

  await expect(pageLoader(url, '/nonexistent/path/to/dir'))
    .rejects.toThrow();
});

test('fails when output directory is not writable', async () => {
  const url = 'https://ru.hexlet.io/courses';
  nock('https://ru.hexlet.io').get('/courses').reply(200, '<html></html>');

  const readOnlyDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'page-loader-'));
  await fsp.chmod(readOnlyDir, 0o444); // read-only

  await expect(pageLoader(url, readOnlyDir))
    .rejects.toThrow();

  await fsp.chmod(readOnlyDir, 0o755);
});