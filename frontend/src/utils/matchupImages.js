const matchupImageModules = import.meta.glob('../assets/matchups/*.{jpg,jpeg,png,webp,avif}', {
  eager: true,
  import: 'default',
  query: '?url',
})

const matchupAliases = {
  'DET-CLE': 'det-cle.jpg',
  'OKC-LAL': 'okc-lal.jpg',
  'NYK-PHI': 'nyk-phi.jpg',
  'SAS-MIN': 'sas-min.jpg',
  'CHC-TEX': 'chc-tex.jpg',
  'NYY-MIL': 'nyy-mil.jpg',
  'ATL-LAD': 'atl-lad.jpg',
  'TB-BOS': 'tb-bos.jpg',
  'BUF-MTL': 'buf-mtl.jpg',
  'VGK-ANA': 'vgk-ana.jpg',
  'CAR-PHI': 'car-phi.jpg',
  'KC-SF': 'kc-sf.jpg',
}

const leagueFallbacks = {
  NBA: 'det-cle.jpg',
  MLB: 'tb-bos.jpg',
  NHL: 'buf-mtl.jpg',
  NFL: 'kc-sf.jpg',
  PGA: 'pga-myrtle.jpg',
}

function assetFor(filename) {
  return matchupImageModules[`../assets/matchups/${filename}`] || ''
}

function matchupKeyFromTitle(title) {
  if (!title) {
    return ''
  }

  return title
    .toUpperCase()
    .replace(/\s+@\s+/g, '-')
    .replace(/\s+AT\s+/g, '-')
    .replace(/[^A-Z0-9-]/g, '')
}

export function matchupImageFor(imageUrl, title, league) {
  if (!imageUrl) {
    return assetFor(matchupAliases[matchupKeyFromTitle(title)] || leagueFallbacks[league])
  }

  const filename = imageUrl.split('/').pop()
  return (
    assetFor(filename) ||
    assetFor(matchupAliases[matchupKeyFromTitle(title)]) ||
    assetFor(leagueFallbacks[league])
  )
}

export function matchupImageFilename(value) {
  return value?.split('/').pop() || ''
}
