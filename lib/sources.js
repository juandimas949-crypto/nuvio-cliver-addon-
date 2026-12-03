async function extractSources(sources, client) {
  const streams = [];
  const processed = new Set();
  for (const source of sources) {
    if (processed.has(source.url)) continue;
    processed.add(source.url);
    try {
      if (source.url.match(/\.(mp4|m3u8|mkv)(\?|$)/i)) {
        streams.push({
          url: source.url,
          title: detectQuality(source.url) + ' - Directo',
          behaviorHints: { bingeGroup: 'cliver' }
        });
        continue;
      }
      const extracted = await extractFromServer(source.url, client);
      if (extracted) streams.push(...extracted);
    } catch (e) {}
  }
  return streams;
}

async function extractFromServer(url, client) {
  const streams = [];
  try {
    const domain = new URL(url).hostname;
    const { data: html } = await client.get(url, { headers: { Referer: 'https://cliver.cc' } });
    const m3u8Match = html.match(/(https?:\/\/[^\s"']+\.m3u8[^\s"']*)/);
    if (m3u8Match) {
      streams.push({
        url: m3u8Match[1],
        title: 'Auto - ' + domain,
        behaviorHints: { bingeGroup: 'cliver' }
      });
    }
    const mp4Matches = html.match(/https?:\/\/[^\s"']+\.mp4[^\s"']*/gi) || [];
    mp4Matches.forEach(videoUrl => {
      streams.push({
        url: videoUrl,
        title: detectQuality(videoUrl) + ' - ' + domain,
        behaviorHints: { bingeGroup: 'cliver' }
      });
    });
  } catch (e) {}
  return streams;
}

function detectQuality(url) {
  const lower = url.toLowerCase();
  if (lower.includes('4k') || lower.includes('2160')) return '🏆 4K';
  if (lower.includes('1080')) return '🥇 1080p';
  if (lower.includes('720')) return '🥈 720p';
  if (lower.includes('480')) return '🥉 480p';
  return '🎬 HD';
}

module.exports = { extractSources };
