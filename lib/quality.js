function sortByQuality(streams) {
  const qualityScore = (stream) => {
    const combined = ((stream.title || '') + ' ' + (stream.url || '')).toLowerCase();
    if (combined.includes('4k') || combined.includes('2160')) return 1000;
    if (combined.includes('1440')) return 900;
    if (combined.includes('1080')) return 800;
    if (combined.includes('720')) return 600;
    if (combined.includes('480')) return 400;
    if (combined.includes('auto') || combined.includes('m3u8')) return 700;
    return 500;
  };
  return streams
    .map(s => ({ ...s, _score: qualityScore(s) }))
    .sort((a, b) => b._score - a._score)
    .map(({ _score, ...s }) => s);
}

module.exports = { sortByQuality };
