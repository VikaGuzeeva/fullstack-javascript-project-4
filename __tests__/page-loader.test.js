import { test, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import nock from 'nock';
import os from 'os';
import path from 'path';
import fsp from 'fs/promises';
import { fileURLToPath } from 'url';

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