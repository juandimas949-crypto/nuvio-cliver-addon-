const { addonBuilder } = require('stremio-addon-sdk');
const Scraper = require('./lib/scraper');
const { sortByQuality } = require('./lib/quality');

const manifest = {
  id: 'community.cliver.cc',
  version: '1.0.0',
  name: 'Cliver HD',
  description: 'Pelis y series de cliver.cc en máxima calidad',
  resources: ['catalog', 'meta', 'stream'],
  types: ['movie', 'series'],
  catalogs: [
    { type: 'movie', id: 'cliver-movies', name: 'Cliver Películas', extra: [{ name: 'search' }, { name: 'skip' }] },
    { type: 'series', id: 'cliver-series', name: 'Cliver Series', extra: [{ name: 'search' }, { name: 'skip' }] }
  ],
  idPrefixes: ['cliver']
};

const builder = new addonBuilder(manifest);
const scraper = new Scraper();

builder.defineCatalogHandler(async ({ type, id, extra = {} }) => {
  try {
    const items = extra.search
      ? await scraper.search(type, extra.search)
      : await scraper.getCatalog(type, extra.skip || 0);
    return {
      metas: items.map(item => ({
        id: 'cliver:' + item.id,
        type: item.type || type,
        name: item.title,
        poster: item.poster,
        description: item.description,
        year: item.year
      }))
    };
  } catch (e) {
    return { metas: [] };
  }
});

builder.defineMetaHandler(async ({ type, id }) => {
  try {
    const contentId = id.replace('cliver:', '');
    const meta = await scraper.getMeta(type, contentId);
    return {
      meta: {
        id: 'cliver:' + meta.id,
        type: type,
        name: meta.title,
        poster: meta.poster,
        background: meta.background,
        description: meta.description,
        year: meta.year,
        videos: meta.videos || []
      }
    };
  } catch (e) {
    return { meta: null };
  }
});

builder.defineStreamHandler(async ({ type, id }) => {
  try {
    const contentId = id.replace('cliver:', '');
    const rawStreams = await scraper.getStreams(type, contentId);
    const streams = sortByQuality(rawStreams);
    return { streams };
  } catch (e) {
    return { streams: [] };
  }
});

module.exports = builder.getInterface();
