import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'
const root = '.output/server/'
const config = JSON.parse(readFileSync(root+'wrangler.json'))
const lib = readFileSync(root+'_libs/unctx+unstorage+skland-kit.mjs','utf8')
if (!lib.includes('createClient as t')) throw Error('Check Nitro chunk exports')
copyFileSync('scripts/roster.mjs',root+'roster.mjs')
config.main = 'roster.mjs'
const id = process.env.SKLAND_KV_ID
if (!id) throw Error('Set SKLAND_KV_ID to the existing attendance namespace ID')
config.kv_namespaces = [{ binding: 'KV', id }]
writeFileSync(root+'wrangler.json', JSON.stringify(config,null,2))
