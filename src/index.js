import axios from 'axios';
import fsp from 'fs/promises';
import path from 'path';

export const buildFilename = (url) => {
  const withoutProtocol = url.replace(/^https?:\/\//, '');
  const slug = withoutProtocol.replace(/[^a-zA-Z0-9]/g, '-');
  return `${slug}.html`;
};

const pageLoader = (url, outputDir = process.cwd()) =>
  axios
    .get(url, { responseType: 'text' })
    .then((response) => response.data)
    .then((content) => {
      const filename = buildFilename(url);
      const filepath = path.join(outputDir, filename);
      return fsp.writeFile(filepath, content).then(() => filepath);
    })
    .catch((error) => {
      throw new Error(`Failed to load "${url}": ${error.message}`);
    });

export default pageLoader;