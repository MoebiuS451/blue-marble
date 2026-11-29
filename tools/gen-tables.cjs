// Writes tools/tables.js (SHOTS and CITIES) from hooks/earth-shader.ts for preview.html.
const fs = require('fs'), path = require('path')
const src = fs.readFileSync(path.join(__dirname, '..', 'hooks', 'earth-shader.ts'), 'utf8')
const grab = name => {
  if (!src.includes(`const ${name} = table([`)) return []
  const body = src.split(`const ${name} = table([`)[1].split('])')[0]
  return JSON.parse('[' + body.replace(/\/\/.*$/gm, '').replace(/\]\s*,?\s*\[/g, '],[').trim().replace(/,\s*$/, '') + ']')
}
const shots = grab('SHOTS'), cities = grab('CITIES')
fs.writeFileSync(path.join(__dirname, 'tables.js'), `window.SHOTS=${JSON.stringify(shots)};window.CITIES=${JSON.stringify(cities)};\n`)
console.log(shots.length, 'shot rows')
