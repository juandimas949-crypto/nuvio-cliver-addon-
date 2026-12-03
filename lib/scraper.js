const axios = require('axios');
const cheerio = require('cheerio');
const NodeCache = require('node-cache');
const { extractSources } = require('./sources');

class Scraper {
  constructor() {
    this.baseUrl = 'https://cliver.cc';
    this.cache = new NodeCache({ stdTTL: 1800 });
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
        'Accept-Language': 'es-ES,es;q=0.9',
        'Referer': this.baseUrl
      }
    });
  }

  async getCatalog(type, skip = 0) {
    const cacheKey = 'catalog_' + type + '_' + skip;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;
    try {
      const page = Math.floor(skip / 20) + 1;
      const url = type === 'movie' ? '/peliculas/page/' + page : '/series/page/' + page;
      const { data: html } = await this.client.get(url);
      const $ = cheerio.load(html);
      const items = [];
      $('.movie-item, .post, article, .item').each((_, el) => {
        const $el = $(el);
        const link = $el.find('a').first().attr('href') || '';
        const title = $el.find('.title, h2, h3').first().text().trim();
        const poster = $el.find('img').first().attr('src') || $el.find('img').first().attr('data-src');
        if (title && link) {
          const id = link.split('/').filter(Boolean).pop();
          items.push({ id, title, poster: poster?.startsWith('http') ? poster : this.baseUrl + poster, type });
        }
      });
      this.cache.set(cacheKey, items);
      return items;
    } catch (e) {
      return [];
    }
  }

  async search(type, query) {
    const cacheKey = 'search_' + type + '_' + query;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;
    try {
      const url = '/buscar?s=' + encodeURIComponent(query);
      const { data: html } = await this.client.get(url);
      const $ = cheerio.load(html);
      const items = [];
      $('.search-result, .movie-item, article').each((_, el) => {
        const $el = $(el);
        const link = $el.find('a').first().attr('href') || '';
        const title = $el.find('.title, h2, h3').first().text().trim();
        const poster = $el.find('img').first().attr('src');
        if (title && link) {
          const id = link.split('/').filter(Boolean).pop();
          items.push({ id, title, poster, type });
        }
      });
      this.cache.set(cacheKey, items);
      return items;
    } catch (e) {
      return [];
    }
  }

  async getMeta(type, id) {
    const cacheKey = 'meta_' + type + '_' + id;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;
    try {
      const url = type === 'movie' ? '/pelicula/' + id : '/serie/' + id;
      const { data: html } = await this.client.get(url);
      const $ = cheerio.load(html);
      const meta = {
        id,
        title: $('h1, .title').first().text().trim(),
        poster: $('img.poster, .poster img').first().attr('src'),
        background: $('.backdrop').first().attr('style')?.match(/url\(['"]?(.+?)['"]?\)/)?.[1],
        description: $('.description, .synopsis, p').first().text().trim(),
        year: $('.year, .date').first().text().trim().match(/\d{4}/)?.[0],
        videos: []
      };
      this.cache.set(cacheKey, meta);
      return meta;
    } catch (e) {
      throw e;
    }
  }

  async getStreams(type, id) {
    const cacheKey = 'streams_' + id;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;
    try {
      const url = type === 'movie' ? '/pelicula/' + id : '/serie/' + id;
      const { data: html } = await this.client.get(url);
      const $ = cheerio.load(html);
      const sources = [];
      $('iframe').each((_, el) => {
        const src = $(el).attr('src');
        if (src) sources.push({ url: src, type: 'iframe' });
      });
      $('a[href*=".mp4"], a[href*="m3u8"], source[src*=".mp4"]').each((_, el) => {
        const u = $(el).attr('href') || $(el).attr('src');
        if (u) sources.push({ url: u, type: 'direct' });
      });
      $('[data-server], [data-url], [data-source]').each((_, el) => {
        const u = $(el).attr('data-server') || $(el).attr('data-url') || $(el).attr('data-source');
        if (u) sources.push({ url: u, type: 'data' });
      });
      const streams = await extractSources(sources, this.client);
      this.cache.set(cacheKey, streams);
      return streams;
    } catch (e) {
      return [];
    }
  }
}

module.exports = Scraper;
